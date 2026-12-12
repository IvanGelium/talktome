const STORAGE_KEY = 'p2p_voice_settings_v1';

const DEFAULT_SETTINGS = {
  nickname: '',
  password: '',
  micId: '',
  speakerId: '',
  micGain: 1.0
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}
