#!/bin/bash
set -e

if [ ! -f /swapfile ]; then
    fallocate -l 1G /swapfile
    chmod 600 /swapfile
    mkswap /swapfile
    swapon /swapfile
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

chmod +x ./relay.new
mv ./relay.new /usr/local/bin/relay

if command -v ufw &> /dev/null; then
    ufw allow 22/tcp
    ufw allow 80/tcp
    ufw allow 443/tcp
fi

cat <<EOF > /etc/systemd/system/p2p-relay.service
[Unit]
Description=TalkToMe P2P Signaling & Static Host
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/relay
Restart=always
RestartSec=3
LimitNOFILE=65535
Environment=GOMEMLIMIT=700MiB
Environment=DOMAIN=natone.ru
AmbientCapabilities=CAP_NET_BIND_SERVICE

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable p2p-relay
systemctl restart p2p-relay
systemctl status p2p-relay --no-pager

