import type { ChatMessage, ChatReplyRef } from '@/types/chat'
import { reactive, ref } from 'vue'
import { useToast } from '@/composables/useToast'
import { useCallStore } from '@/features/call/store'
import { useHiddenMessages } from '@/features/chat/hiddenMessages'
import { sanitizeAndLinkify } from '@/features/chat/messageHtml'
import { useChatStore } from '@/features/chat/store'
import { useDirectSession } from '@/features/direct/session'
import { useGroupSession } from '@/features/groups/session'
import { t } from '@/i18n'
import { mediaDbService } from '@/services/db/mediaDb'
import { useFileShare } from '@/services/fileShare'
import { useUserStore } from '@/store/useUserStore'

export interface ChatPanelActionsOptions {
  isMainMode: () => boolean
  isDmMode: () => boolean
}

export function useChatPanelActions(options: ChatPanelActionsOptions) {
  const userStore = useUserStore()
  const {
    postChatMessage,
    requestCallImage,
    loadOlderCallMessages,
    state: callState,
  } = useCallStore()
  const chatStore = useChatStore()
  const directSession = useDirectSession()
  const fileShare = useFileShare()
  const groupSession = useGroupSession()
  const replyingTo = ref<ChatReplyRef | null>(null)
  const toast = useToast()
  const {
    isMessageHidden,
    hideMessage: hideMessageState,
    unhideMessage,
    deleteMessageLocally,
  } = useHiddenMessages()
  const pendingImageRequests = reactive(new Set<string>())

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

  async function handleStartDmCall() {
    await directSession.startDirectCall()
  }

  async function handleAcceptDmCall() {
    await directSession.acceptDirectCall()
  }

  async function handleShareFile(file: File) {
    const offer = await fileShare.registerSharedFile(file)
    await chatStore.sendTextMessage(t('chat.file_label', { name: (offer.fileName) }), '', undefined, offer)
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

  function hideMessage(message: ChatMessage) {
    hideMessageState(message.id)
    toast.show(t('chat.message_hidden_it_can_be_shown_through_the_button_with_a_hidden'))
  }

  function showMessage(message: ChatMessage) {
    if (isMessageHidden(message.id))
      unhideMessage(message.id)
  }

  async function deleteMessage(message: ChatMessage) {
    if (message.imageUrl) {
      URL.revokeObjectURL(message.imageUrl)
      message.imageUrl = undefined
    }
    await mediaDbService.deleteMedia(message.id).catch(() => {})
    deleteMessageLocally(message.id)
    toast.show(t('chat.post_deleted'))
  }

  async function clearImageCache(messages: readonly ChatMessage[]) {
    const images = messages.filter(message => message.hasImage || message.imageUrl)
    for (const message of images) {
      if (message.imageUrl) {
        URL.revokeObjectURL(message.imageUrl)
        message.imageUrl = undefined
      }
      await mediaDbService.deleteMedia(message.id).catch(() => {})
    }
    toast.show(t('chat.this_chat_s_image_cache_has_been_cleared'), 'success')
  }

  function isImageRequestPending(messageId: string): boolean {
    return pendingImageRequests.has(messageId)
  }

  async function requestImage(message: ChatMessage) {
    if (pendingImageRequests.has(message.id) || message.imageUrl)
      return

    let sent = false
    if (options.isMainMode()) {
      if (options.isDmMode()) {
        sent = await directSession.requestDirectImage(message.id)
      }
      else if (groupSession.state.onlineMembers.size > 1) {
        sent = await groupSession.requestMessageImage(message.id)
      }
    }
    else {
      const callSent = Object.keys(callState.peers).length > 0
        ? requestCallImage(message.id)
        : false
      const groupSent = await groupSession.requestMessageImage(message.id)
      sent = callSent || groupSent
    }

    if (!sent) {
      toast.show(t('chat.now_there_is_no_one_to_download_this_image'), 'error')
      return
    }

    pendingImageRequests.add(message.id)
    window.setTimeout(async () => {
      pendingImageRequests.delete(message.id)
      if (message.imageUrl)
        return

      const cached = await mediaDbService.getMediaBlob(message.id).catch(() => undefined)
      if (cached) {
        message.imageUrl = URL.createObjectURL(cached)
        return
      }
      toast.show(t('chat.failed_to_retrieve_image_participants_do_not_have_a_copy_of_it'), 'error')
    }, 2500)
  }

  async function loadOlderMessages(): Promise<boolean> {
    if (options.isMainMode()) {
      if (options.isDmMode())
        return directSession.loadOlderDirectMessages()
      return groupSession.loadOlderGroupMessages()
    }
    return loadOlderCallMessages()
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
    hideMessage,
    showMessage,
    deleteMessage,
    clearImageCache,
    isImageRequestPending,
    requestImage,
    loadOlderMessages,
  }
}
