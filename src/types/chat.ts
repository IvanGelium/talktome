export interface ChatReplyRef {
  messageId: string
  authorName: string
  previewText: string
}

export interface ChatFileOffer {
  fileId: string
  fileName: string
  fileSize: number
  mimeType: string
  isStopped?: boolean
}

export interface ChatMessage {
  id: string
  contextId: string
  senderPeerId: string

  authorName: string
  avatarId: string
  html: string
  plainText: string
  timestamp: number
  replyTo?: ChatReplyRef
  hasImage?: boolean
  imageUrl?: string
  fileOffer?: ChatFileOffer
}
