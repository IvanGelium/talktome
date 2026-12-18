import type { ChatMessage, ChatReplyRef } from '@/types/chat'
import { ref } from 'vue'
import { useCallStore } from '@/features/call/store'
import { sanitizeAndLinkify } from '@/features/chat/messageHtml'
import { useChatStore } from '@/features/chat/store'
import { useDirectSession } from '@/features/direct/session'
import { useGroupSession } from '@/features/groups/session'
import { getProcessedStream, initMicStream } from '@/services/audio'
import { useFileShare } from '@/services/fileShare'
import { useUserStore } from '@/store/useUserStore'

export interface ChatPanelActionsOptions {
  isMainMode: () => boolean
  isDmMode: () => boolean
}

export function useChatPanelActions(options: ChatPanelActionsOptions) {
  const userStore = useUserStore()
  const { postChatMessage } = useCallStore()
  const chatStore = useChatStore()
  const directSession = useDirectSession()
  const fileShare = useFileShare()
  const groupSession = useGroupSession()
  const replyingTo = ref<ChatReplyRef | null>(null)

  async function handleSend(payload: { html: string, plainText: string, imageBlob?: Blob }) {
    const cleanHtml = sanitizeAndLinkify(payload.html)

    if (options.isMainMode()) {
      chatStore.setReplyTo(replyingTo.value)
      await chatStore.sendTextMessage(payload.plainText, cleanHtml, payload.imageBlob)
    }
    else {
      await postChatMessage({
        html: cleanHtml,
        plainText: payload.plainText,
        replyTo: replyingTo.value ?? undefined,
        imageBlob: payload.imageBlob,
      })
    }

    replyingTo.value = null
  }

  function startReply(message: ChatMessage) {
    replyingTo.value = {
      messageId: message.id,
      authorName: message.authorName,
      previewText: message.plainText.slice(0, 80),
    }
  }

  async function ensureLocalMic(): Promise<MediaStream | null> {
    if (!getProcessedStream()) {
      const audioConfig = userStore.profile.value?.audio
      await initMicStream({
        micId: audioConfig?.inputDeviceId,
        micGain: (audioConfig?.micVolume ?? 100) / 100,
        useRnnoise: audioConfig?.noiseSuppression ?? true,
      })
    }
    return getProcessedStream()
  }

  async function handleStartDmCall() {
    const stream = await ensureLocalMic()
    if (stream) {
      await directSession.startDirectCall(stream)
    }
  }

  async function handleAcceptDmCall() {
    const stream = await ensureLocalMic()
    if (stream) {
      await directSession.acceptDirectCall(stream)
    }
  }

  async function handleShareFile(file: File) {
    const offer = fileShare.registerSharedFile(file)
    await chatStore.sendTextMessage(`Файл: ${offer.fileName}`, '', undefined, offer)
  }

  function isFileOwnerOnline(ownerId: string): boolean {
    if (options.isDmMode()) {
      return directSession.state.isFriendOnline
    }
    return groupSession.state.onlineMembers.has(ownerId)
  }

  async function handleDownloadFile(message: ChatMessage) {
    if (!message.fileOffer)
      return
    await fileShare.startDownload(message.fileOffer, message.senderPeerId, async (type, fields, toPeerId) => {
      if (options.isDmMode()) {
        await directSession.sendDirectFilePacket(type, fields, toPeerId)
      }
      else {
        await groupSession.sendGroupFilePacket(type, fields, toPeerId)
      }
    })
  }

  return {
    userStore,
    fileShare,
    groupSession,
    replyingTo,
    handleSend,
    startReply,
    handleStartDmCall,
    handleAcceptDmCall,
    handleShareFile,
    isFileOwnerOnline,
    handleDownloadFile,
  }
}
