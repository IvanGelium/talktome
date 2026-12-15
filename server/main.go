package main

import (
	"context"
	"crypto/tls"
	"embed"
	"io/fs"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path"
	"strings"
	"sync"
	"syscall"
	"time"

	"github.com/gorilla/websocket"
	"github.com/pion/stun/v3"
	"golang.org/x/crypto/acme/autocert"
)

//go:embed all:dist
var distFS embed.FS

const (
	writeWait      = 5 * time.Second
	pongWait       = 60 * time.Second
	pingPeriod     = 30 * time.Second
	maxMessageSize = 65536
)

// --- 1. Встроенный легкий STUN-сервер (UDP :3478) ---

func startStunServer(addr string) *net.UDPConn {
	udpAddr, err := net.ResolveUDPAddr("udp4", addr)
	if err != nil {
		log.Fatalf("[STUN] Ошибка адреса: %v", err)
	}

	conn, err := net.ListenUDP("udp4", udpAddr)
	if err != nil {
		log.Fatalf("[STUN] Ошибка запуска UDP %s: %v", addr, err)
	}

	go func() {
		buf := make([]byte, 1500)
		for {
			n, remoteAddr, err := conn.ReadFromUDP(buf)
			if err != nil {
				return // Сокет закрыт при остановке сервера
			}

			msg := new(stun.Message)
			msg.Raw = make([]byte, n)
			copy(msg.Raw, buf[:n])

			if err := msg.Decode(); err != nil {
				continue // Игнорируем не-STUN мусор
			}

			// Отвечаем только на классический STUN Binding Request
			if msg.Type == stun.BindingRequest {
				res, err := stun.Build(
					msg,
					stun.BindingSuccess,
					&stun.XORMappedAddress{
						IP:   remoteAddr.IP,
						Port: remoteAddr.Port,
					},
					stun.Fingerprint,
				)
				if err == nil {
					_, _ = conn.WriteToUDP(res.Raw, remoteAddr)
				}
			}
		}
	}()

	log.Printf("[STUN] Запущен на UDP %s", addr)
	return conn
}

// --- 2. Менеджер WebSocket-комнат (Signaling) ---

type OutboundMsg struct {
	msgType int
	data    []byte
}

type Client struct {
	hub   *Hub
	topic string
	conn  *websocket.Conn
	send  chan OutboundMsg
}

type Hub struct {
	mu     sync.RWMutex
	topics map[string]map[*Client]struct{}
}

func newHub() *Hub {
	return &Hub{
		topics: make(map[string]map[*Client]struct{}),
	}
}

func (h *Hub) join(c *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.topics[c.topic] == nil {
		h.topics[c.topic] = make(map[*Client]struct{})
	}
	h.topics[c.topic][c] = struct{}{}
}

func (h *Hub) leave(c *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if clients, ok := h.topics[c.topic]; ok {
		if _, exists := clients[c]; exists {
			delete(clients, c)
			close(c.send)
			if len(clients) == 0 {
				delete(h.topics, c.topic)
			}
		}
	}
}

func (h *Hub) broadcast(sender *Client, msg OutboundMsg) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	for client := range h.topics[sender.topic] {
		if client == sender {
			continue
		}
		select {
		case client.send <- msg:
		default:
		}
	}
}

func (c *Client) readPump() {
	defer func() {
		c.hub.leave(c)
		c.conn.Close()
	}()

	c.conn.SetReadLimit(maxMessageSize)
	_ = c.conn.SetReadDeadline(time.Now().Add(pongWait))
	c.conn.SetPongHandler(func(string) error {
		_ = c.conn.SetReadDeadline(time.Now().Add(pongWait))
		return nil
	})

	for {
		msgType, data, err := c.conn.ReadMessage()
		if err != nil {
			break
		}
		c.hub.broadcast(c, OutboundMsg{msgType: msgType, data: data})
	}
}

func (c *Client) writePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		c.conn.Close()
	}()

	for {
		select {
		case msg, ok := <-c.send:
			_ = c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if !ok {
				_ = c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}
			if err := c.conn.WriteMessage(msg.msgType, msg.data); err != nil {
				return
			}

		case <-ticker.C:
			_ = c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  4096,
	WriteBufferSize: 4096,
	CheckOrigin:     func(r *http.Request) bool { return true },
}

func handleWS(hub *Hub, w http.ResponseWriter, r *http.Request) {
	topic := r.URL.Query().Get("topic")
	if topic == "" || len(topic) > 128 {
		http.Error(w, "invalid topic", http.StatusBadRequest)
		return
	}

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		return
	}

	client := &Client{
		hub:   hub,
		topic: topic,
		conn:  conn,
		send:  make(chan OutboundMsg, 64),
	}

	hub.join(client)

	go client.writePump()
	client.readPump()
}

// --- 3. Раздача SPA ---

func spaHandler(staticFS fs.FS, basePrefix string) http.HandlerFunc {
	fileServer := http.FileServer(http.FS(staticFS))

	indexHTML, err := fs.ReadFile(staticFS, "index.html")
	if err != nil {
		log.Fatalf("index.html не найден в dist: %v", err)
	}

	return func(w http.ResponseWriter, r *http.Request) {
		relPath := strings.TrimPrefix(r.URL.Path, basePrefix)
		cleanPath := strings.TrimPrefix(path.Clean("/"+relPath), "/")

		if cleanPath != "" && cleanPath != "index.html" {
			if info, err := fs.Stat(staticFS, cleanPath); err == nil && !info.IsDir() {
				if strings.HasPrefix(cleanPath, "assets/") {
					w.Header().Set("Cache-Control", "public, max-age=604800, immutable")
				}
				r.URL.Path = "/" + cleanPath
				fileServer.ServeHTTP(w, r)
				return
			}
		}

		w.Header().Set("Cache-Control", "no-cache")
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(indexHTML)
	}
}

func main() {
	domain := os.Getenv("DOMAIN") // natone.ru

	// Запускаем встроенный STUN на UDP :3478
	stunConn := startStunServer("0.0.0.0:3478")
	defer stunConn.Close()

	hub := newHub()
	subFS, err := fs.Sub(distFS, "dist")
	if err != nil {
		log.Fatal(err)
	}

	mux := http.NewServeMux()

	mux.HandleFunc("/talktome/ws", func(w http.ResponseWriter, r *http.Request) {
		handleWS(hub, w, r)
	})

	mux.HandleFunc("/talktome/", spaHandler(subFS, "/talktome"))
	mux.HandleFunc("/talktome", func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, "/talktome/", http.StatusMovedPermanently)
	})

	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/" {
			http.Redirect(w, r, "/talktome/", http.StatusMovedPermanently)
			return
		}
		http.NotFound(w, r)
	})

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)

	if domain != "" {
		certManager := &autocert.Manager{
			Prompt:     autocert.AcceptTOS,
			HostPolicy: autocert.HostWhitelist(domain, "www."+domain),
			Cache:      autocert.DirCache("/var/cache/p2p-certs"),
		}

		httpSrv := &http.Server{
			Addr:    ":80",
			Handler: certManager.HTTPHandler(nil),
		}
		go func() {
			if err := httpSrv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
				log.Fatalf("[HTTP] Ошибка: %v", err)
			}
		}()

		httpsSrv := &http.Server{
			Addr:    ":443",
			Handler: mux,
			TLSConfig: &tls.Config{
				GetCertificate: certManager.GetCertificate,
				MinVersion:     tls.VersionTLS12,
			},
		}

		go func() {
			log.Printf("[HTTPS] Сервер запущен: https://%s/talktome/", domain)
			if err := httpsSrv.ListenAndServeTLS("", ""); err != nil && err != http.ErrServerClosed {
				log.Fatalf("[HTTPS] Ошибка: %v", err)
			}
		}()

		<-stop
		log.Println("Остановка сервера...")
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = httpsSrv.Shutdown(ctx)
		_ = httpSrv.Shutdown(ctx)
	} else {
		port := os.Getenv("PORT")
		if port == "" {
			port = "8080"
		}
		srv := &http.Server{
			Addr:    ":" + port,
			Handler: mux,
		}
		go func() {
			log.Printf("[HTTP] Локальный запуск: http://localhost:%s/talktome/", port)
			if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
				log.Fatal(err)
			}
		}()

		<-stop
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(ctx)
	}
}
