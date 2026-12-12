import { createApp, reactive } from './vendor-vue.js';
import { loadSettings, saveSettings } from './storage.js';
import {
  getAudioDevices,
  initMicStream,
  setMicGain,
  setMuted,
  getProcessedStream,
  applySpeakerToElement,
  watchStreamVolume
} from './audio.js';
import {
  connectToRoom,
  broadcastMyState,
  startScreenShare,
  stopScreenShare,
  disconnectFromRoom
} from './rtc.js';

const peerStopWatchers = new Map();

const state = reactive({
  screen: 'lobby',
  errorMsg: '',
  micLevel: 0,
  mics: [],
  speakers: [],
  settings: loadSettings(),

  myId: null,
  isMuted: false,
  isSharingScreen: false,
  activeSharerId: null,
  peers: {},

  get peerList() {
    return Object.values(this.peers);
  },

  get amISpeaking() {
    return !this.isMuted && this.micLevel > 8;
  },

  get activeSharerName() {
    if (!this.activeSharerId) return '';
    if (this.activeSharerId === this.myId) return `${this.settings.nickname} (Вы)`;
    return this.peers[this.activeSharerId]?.name || 'Участник';
  },

  async init() {
    await this.setupAudio();
    await this.refreshDevices();
  },

  async refreshDevices() {
    try {
      const savedMic = this.settings.micId;
      const savedSpk = this.settings.speakerId;

      const { mics, speakers } = await getAudioDevices();
      this.mics = mics;
      this.speakers = speakers;

      this.settings.micId = mics.some(m => m.deviceId === savedMic) ? savedMic : '';
      this.settings.speakerId = speakers.some(s => s.deviceId === savedSpk) ? savedSpk : '';
      this.save();
    } catch {
      this.errorMsg = 'Не удалось получить список аудиоустройств';
    }
  },

  async setupAudio() {
    this.errorMsg = '';
    try {
      await initMicStream({
        micId: this.settings.micId,
        micGain: this.settings.micGain,
        useRnnoise: this.settings.noiseSuppression,
        onLevel: lvl => { this.micLevel = lvl; }
      });
      setMuted(this.isMuted);
    } catch (err) {
      console.error(err);
      this.errorMsg = 'Нет доступа к микрофону. Проверьте разрешения браузера.';
    }
  },

  save() {
    saveSettings(this.settings);
  },

  updateGain() {
    setMicGain(this.settings.micGain);
    this.save();
  },

  async onMicChange() {
    this.save();
    await this.setupAudio();
  },

  async onNoiseToggle() {
    this.save();
    await this.setupAudio();
  },

  getMyPublicState() {
    return {
      name: String(this.settings.nickname || 'Аноним'),
      isMuted: Boolean(this.isMuted),
      isSharingScreen: Boolean(this.isSharingScreen)
    };
  },

  async joinCall() {
    if (!getProcessedStream()) {
      await this.setupAudio();
      if (!getProcessedStream()) return;
    }

    this.save();
    this.peers = {};
    this.isMuted = false;
    this.isSharingScreen = false;
    this.activeSharerId = null;
    setMuted(false);

    this.myId = await connectToRoom({
      password: String(this.settings.password),
      localAudioStream: getProcessedStream(),
      getMyState: () => this.getMyPublicState(),
      callbacks: {
        onPeerJoin: peerId => {
          if (!this.peers[peerId]) {
            this.peers[peerId] = {
              id: peerId,
              name: 'Подключение...',
              isMuted: false,
              isSharingScreen: false,
              isSpeaking: false
            };
          }
        },
        onPeerLeave: peerId => {
          if (peerStopWatchers.has(peerId)) {
            peerStopWatchers.get(peerId)();
            peerStopWatchers.delete(peerId);
          }
          if (this.activeSharerId === peerId) {
            this.activeSharerId = null;
            this.attachVideoStream(null);
          }
          delete this.peers[peerId];
        },
        onPeerStateUpdate: (peerId, data) => {
          if (!this.peers[peerId]) {
            this.peers[peerId] = { id: peerId, isSpeaking: false };
          }
          this.peers[peerId].name = data.name;
          this.peers[peerId].isMuted = data.isMuted;
          this.peers[peerId].isSharingScreen = data.isSharingScreen;

          if (data.isSharingScreen) {
            this.activeSharerId = peerId;
          } else if (this.activeSharerId === peerId) {
            this.activeSharerId = null;
            this.attachVideoStream(null);
          }
        },
        onScreenStream: (peerId, stream) => {
          this.activeSharerId = stream ? peerId : null;
          this.attachVideoStream(stream);
        },
        onAudioElementCreated: audioEl => {
          applySpeakerToElement(audioEl, this.settings.speakerId);
        },
        onAudioStream: (peerId, stream) => {
          if (peerStopWatchers.has(peerId)) {
            peerStopWatchers.get(peerId)();
          }
          const stop = watchStreamVolume(stream, isSpeaking => {
            if (this.peers[peerId]) {
              this.peers[peerId].isSpeaking = isSpeaking;
            }
          });
          peerStopWatchers.set(peerId, stop);
        }
      }
    });

    this.screen = 'call';
  },

  toggleMute() {
    this.isMuted = !this.isMuted;
    setMuted(this.isMuted);
    broadcastMyState(this.getMyPublicState());
  },

  async toggleScreenShare() {
    if (this.activeSharerId && this.activeSharerId !== this.myId) return;

    if (this.isSharingScreen) {
      stopScreenShare();
      this.isSharingScreen = false;
      this.activeSharerId = null;
      this.attachVideoStream(null);
      broadcastMyState(this.getMyPublicState());
    } else {
      try {
        const stream = await startScreenShare(() => {
          this.isSharingScreen = false;
          this.activeSharerId = null;
          this.attachVideoStream(null);
          broadcastMyState(this.getMyPublicState());
        });

        this.isSharingScreen = true;
        this.activeSharerId = this.myId;
        this.attachVideoStream(stream);
        broadcastMyState(this.getMyPublicState());
      } catch (err) {
        console.warn('Отмена демонстрации экрана:', err);
      }
    }
  },

  attachVideoStream(stream) {
    setTimeout(() => {
      const videoEl = document.getElementById('screen-video');
      if (!videoEl) return;
      videoEl.srcObject = stream;
      videoEl.muted = (this.activeSharerId === this.myId);
    }, 50);
  },

  leaveCall() {
    peerStopWatchers.forEach(stop => stop());
    peerStopWatchers.clear();
    disconnectFromRoom();
    this.peers = {};
    this.isSharingScreen = false;
    this.activeSharerId = null;
    this.screen = 'lobby';
  }
});

createApp(state).mount('#app');
