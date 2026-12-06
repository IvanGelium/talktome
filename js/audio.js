import { RnnoiseWorkletNode, loadRnnoise } from './vendor-rnnoise.js';

let audioCtx = null;
let rawMicStream = null;
let rnnoiseNode = null;
let rnnoiseWasmBinary = null;
let isWorkletRegistered = false;
let gainNode = null;
let processedStream = null;
let analyser = null;
let meterRaf = null;

export async function getAudioDevices() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return {
    mics: devices.filter(d => d.kind === 'audioinput'),
    speakers: devices.filter(d => d.kind === 'audiooutput')
  };
}

export async function initMicStream({ micId, micGain, useRnnoise = true, onLevel }) {
  if (rawMicStream) {
    rawMicStream.getTracks().forEach(t => t.stop());
  }
  if (rnnoiseNode) {
    rnnoiseNode.disconnect();
    rnnoiseNode.destroy();
    rnnoiseNode = null;
  }

  const constraints = {
    audio: {
      deviceId: micId ? { exact: micId } : undefined,
      echoCancellation: true,
      noiseSuppression: !useRnnoise,
      autoGainControl: false
    }
  };

  try {
    rawMicStream = await navigator.mediaDevices.getUserMedia(constraints);
  } catch (err) {
    if (micId && err.name === 'OverconstrainedError') {
      rawMicStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } else {
      throw err;
    }
  }

  if (!audioCtx) {
    audioCtx = new AudioContext({ sampleRate: 48000 });
  }
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const source = audioCtx.createMediaStreamSource(rawMicStream);

  gainNode = audioCtx.createGain();
  gainNode.gain.value = micGain;

  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;

  const destination = audioCtx.createMediaStreamDestination();

  let lastNode = source;
  if (useRnnoise) {
    try {
      if (!isWorkletRegistered) {
        await audioCtx.audioWorklet.addModule('./js/rnnoise-worklet.js');
        isWorkletRegistered = true;
      }
      if (!rnnoiseWasmBinary) {
        rnnoiseWasmBinary = await loadRnnoise({
          url: './js/rnnoise.wasm',
          simdUrl: './js/rnnoise.wasm'
        });
      }
      rnnoiseNode = new RnnoiseWorkletNode(audioCtx, {
        wasmBinary: rnnoiseWasmBinary,
        maxChannels: 1
      });
      lastNode.connect(rnnoiseNode);
      lastNode = rnnoiseNode;
      console.log('[Audio] RNNoise WASM шумоподавление активно');
    } catch (e) {
      console.warn('[Audio] Не удалось запустить RNNoise, работаем без него:', e);
    }
  }

  lastNode.connect(gainNode);
  gainNode.connect(analyser);
  gainNode.connect(destination);

  processedStream = destination.stream;
  startMeter(onLevel);

  return processedStream;
}

export function setMicGain(value) {
  if (gainNode) gainNode.gain.value = value;
}

export function setMuted(isMuted) {
  if (!processedStream) return;
  processedStream.getAudioTracks().forEach(track => {
    track.enabled = !isMuted;
  });
}

export function getProcessedStream() {
  return processedStream;
}

export async function applySpeakerToElement(mediaEl, speakerId) {
  if (!mediaEl || !speakerId || typeof mediaEl.setSinkId !== 'function') return;
  try {
    await mediaEl.setSinkId(speakerId);
  } catch (err) {
    console.warn('Браузер не дал сменить устройство вывода:', err);
  }
}

export function watchStreamVolume(stream, onSpeakingChange) {
  if (!audioCtx) audioCtx = new AudioContext({ sampleRate: 48000 });
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const source = audioCtx.createMediaStreamSource(stream);
  const peerAnalyser = audioCtx.createAnalyser();
  peerAnalyser.fftSize = 256;
  source.connect(peerAnalyser);

  const dataArray = new Uint8Array(peerAnalyser.frequencyBinCount);
  let wasSpeaking = false;

  const intervalId = setInterval(() => {
    peerAnalyser.getByteFrequencyData(dataArray);
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
    const avg = sum / dataArray.length;

    const isSpeaking = avg > 8;
    if (isSpeaking !== wasSpeaking) {
      wasSpeaking = isSpeaking;
      onSpeakingChange(isSpeaking);
    }
  }, 65);

  return () => {
    clearInterval(intervalId);
    source.disconnect();
    peerAnalyser.disconnect();
  };
}

function startMeter(onLevel) {
  if (meterRaf) cancelAnimationFrame(meterRaf);
  const dataArray = new Uint8Array(analyser.frequencyBinCount);

  const tick = () => {
    if (!analyser) return;
    analyser.getByteFrequencyData(dataArray);
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
    const avg = sum / dataArray.length;
    onLevel(Math.min(100, Math.round((avg / 128) * 100)));
    meterRaf = requestAnimationFrame(tick);
  };
  tick();
}
