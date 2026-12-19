import type { ChatFileOffer, ChatMessage, ChatReplyRef } from '@/types/chat'
import { computed, reactive, readonly } from 'vue'
import { PacketCodec } from '@/core/codec'
import { clearChatUnread, dmUnreadKey, groupTextUnreadKey } from '@/features/chat/unread'
import { useDirectSession } from '@/features/direct/session'
import { useGroupSession } from '@/features/groups/session'
import { t } from '@/i18n'
import { useUserStore } from '@/store/useUserStore'

export type ChatContextMode = 'group-channel' | 'dm' | null

interface ChatStoreState {
  mode: ChatContextMode
  activeChannelId: string | null
  activeFriendId: string | null
  replyingTo: ChatReplyRef | null
}

const state = reactive<ChatStoreState>({
  mode: null,
  activeChannelId: null,
  activeFriendId: null,
  replyingTo: null,
})

export function useChatStore() {
  const userStore = useUserStore()
  const groupSession = useGroupSession()
  const directSession = useDirectSession()

  const messages = computed<readonly ChatMessage[]>(() => {
    if (state.mode === 'group-channel') {
      return groupSession.state.channelMessages
    }
    if (state.mode === 'dm') {
      return directSession.state.messages
    }
    return []
  })

  const chatTitle = computed<string>(() => {
    if (state.mode === 'group-channel' && state.activeChannelId) {
      const ch = userStore.activeGroup.value?.channels.find(c => c.id === state.activeChannelId)
      return ch
        ? `# ${ch.name}`
        : t('chat.chat')
    }
    if (state.mode === 'dm' && state.activeFriendId) {
      const peer = userStore.peers.value.find(p => p.id === state.activeFriendId)
      const onlineMember = groupSession.state.onlineMembers.get(state.activeFriendId)
      return peer?.nickname || onlineMember?.nickname || `User_${state.activeFriendId.slice(0, 6)}`
    }
    return ''
  })

  /** Открыть текстовый канал внутри текущей группы */
  async function openGroupTextChannel(groupId: string, channelId: string): Promise<void> {
    state.mode = 'group-channel'
    state.activeChannelId = channelId
    state.activeFriendId = null
    state.replyingTo = null

    userStore.selectGroup(groupId)
    userStore.selectTextChannel(channelId)

    // Если группа еще не подключена — подключаем её P2P-лобби
    if (groupSession.state.activeGroupId !== groupId) {
      const group = userStore.groups.value.find(g => g.id === groupId)
      if (group) {
        await groupSession.joinGroupSession(group)
      }
    }
    else {
      await groupSession.loadChannelHistory(groupId, channelId)
    }
    clearChatUnread(groupTextUnreadKey(groupId, channelId))
  }

  /** Открыть личную переписку 1-на-1 с пиром */
  async function openDirectChat(friendId: string): Promise<boolean> {
    // Используем транспорт текущей активной группы (если есть) или дефолтный сервер
    const transport = userStore.activeGroup.value?.transport
    const opened = await directSession.openDirectChat(friendId, transport)
    if (!opened)
      return false

    state.mode = 'dm'
    state.activeFriendId = friendId
    state.activeChannelId = null
    state.replyingTo = null
    clearChatUnread(dmUnreadKey(friendId))
    return true
  }

  /** Отправить текстовое сообщение в текущий открытый чат */
  async function sendTextMessage(plainText: string, html?: string, imageBlob?: Blob, fileOffer?: ChatFileOffer): Promise<void> {
    const profile = userStore.profile.value
    const trimmed = plainText.trim()
    if (!profile || (!trimmed && !imageBlob) || !state.mode)
      return

    const contextId = state.mode === 'group-channel'
      ? (state.activeChannelId ?? '')
      : (state.activeFriendId ?? '')

    if (!contextId)
      return

    const msg: ChatMessage = {
      id: PacketCodec.toHex(PacketCodec.generateUuidV7()),
      contextId,
      fileOffer,
      senderPeerId: profile.id,
      authorName: profile.nickname,
      avatarId: profile.avatarId,
      html: html ?? trimmed,
      plainText: trimmed,
      timestamp: Date.now(),
      hasImage: Boolean(imageBlob),
      ...(state.replyingTo
        ? {
            replyTo: { ...state.replyingTo },
          }
        : {}),
    }

    state.replyingTo = null

    if (state.mode === 'group-channel' && state.activeChannelId) {
      await groupSession.sendChannelMessage(state.activeChannelId, msg, imageBlob)
    }
    else if (state.mode === 'dm') {
      await directSession.sendDirectMessage(msg, imageBlob)
    }
  }

  function setReplyTo(ref: ChatReplyRef | null): void {
    state.replyingTo = ref
  }

  return {
    state: readonly(state),
    messages,
    chatTitle,
    openGroupTextChannel,
    openDirectChat,
    sendTextMessage,
    setReplyTo,
  }
}
