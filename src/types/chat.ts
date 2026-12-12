export interface ChatReplyRef {
  messageId: string
  authorName: string
  previewText: string
}

export interface ChatMessage {
  id: string
  senderPeerId: string
  senderUserId: string
  authorName: string
  avatarId: string
  html: string
  plainText: string
  timestamp: number
  replyTo?: ChatReplyRef
  attachmentKeys?: readonly string[]
}
