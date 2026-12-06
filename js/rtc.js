import { joinRoom } from './vendor-trystero.js';

let room = null;
let myPeerId = null;
let sendStateAction = null;
let screenStream = null;
const remoteAudioEls = new Map();

export function getMyPeerId() {
  return myPeerId;
}

export async function connectToRoom({ password, localAudioStream, getMyState, callbacks }) {
  room = joinRoom(
    {
      appId: 'p2p-gaming-voice-chat',
      password
    },
    `room-${password}`
  );

  const selfInfo = await room.getSelf();
  myPeerId = selfInfo.peerId;

  const stateAction = room.makeAction('peerState');

  // Подписываемся на входящие сообщения через .onMessage!
  stateAction.onMessage((data, meta) => {
    const peerId = meta?.peerId || data?.senderId;
    if (!peerId || peerId === myPeerId || !data) return;
    callbacks.onPeerStateUpdate(peerId, data);
  });

  sendStateAction = (stateObj, targetPeerId) => {
    const payload = { ...stateObj, senderId: myPeerId };
    return targetPeerId
      ? stateAction.send(payload, { target: targetPeerId })
      : stateAction.send(payload);
  };

  // 1. Кто-то зашел в комнату
  room.onPeerJoin(event => {
    const peerId = typeof event === 'string' ? event : event.peerId;
    if (!peerId || peerId === myPeerId) return;

    callbacks.onPeerJoin(peerId);

    if (localAudioStream) {
      room.addStream(localAudioStream, { to: peerId });
    }
    if (screenStream) {
      room.addStream(screenStream, { to: peerId });
    }
    sendStateAction(getMyState(), peerId);

  });

  // 2. Кто-то вышел
  room.onPeerLeave(event => {
    const peerId = typeof event === 'string' ? event : event.peerId;
    if (!peerId) return;

    removePeerAudio(peerId);
    callbacks.onPeerLeave(peerId);
  });

  // 3. Пришел аудио или видео поток от друга
  room.onPeerStream((stream, meta) => {
    const peerId = typeof meta === 'string' ? meta : meta.peerId;
    if (!peerId || peerId === myPeerId) return;

    const hasVideo = stream.getVideoTracks().length > 0;

    if (hasVideo) {
      callbacks.onScreenStream(peerId, stream);
      stream.getVideoTracks()[0].onended = () => {
        callbacks.onScreenStream(peerId, null);
      };
    } else {
      let audioEl = remoteAudioEls.get(peerId);
      if (!audioEl) {
        audioEl = new Audio();
        audioEl.autoplay = true;
        remoteAudioEls.set(peerId, audioEl);
      }
      audioEl.srcObject = stream;
      callbacks.onAudioElementCreated(audioEl);
      if (callbacks.onAudioStream) {
        callbacks.onAudioStream(peerId, stream);
      }
    }
  });

  return myPeerId;
}


function removePeerAudio(peerId) {
  const audioEl = remoteAudioEls.get(peerId);
  if (audioEl) {
    audioEl.srcObject = null;
    remoteAudioEls.delete(peerId);
  }
}

export function broadcastMyState(stateObj) {
  if (sendStateAction) {
    sendStateAction(stateObj);
  }
}

export async function startScreenShare(onStoppedCallback) {
  if (!room) return null;

  screenStream = await navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: { ideal: 60, max: 60 } },
    audio: true
  });

  room.addStream(screenStream);

  screenStream.getVideoTracks()[0].onended = () => {
    stopScreenShare();
    if (onStoppedCallback) onStoppedCallback();
  };

  return screenStream;
}

export function stopScreenShare() {
  if (!screenStream) return;
  if (room) {
    room.removeStream(screenStream);
  }
  screenStream.getTracks().forEach(t => t.stop());
  screenStream = null;
}

export function disconnectFromRoom() {
  stopScreenShare();
  remoteAudioEls.forEach(el => { el.srcObject = null; });
  remoteAudioEls.clear();
  if (room) {
    room.leave();
    room = null;
  }
  myPeerId = null;
  sendStateAction = null;
}
