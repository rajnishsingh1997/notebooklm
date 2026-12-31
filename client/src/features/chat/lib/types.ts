import type { UIMessage } from 'ai'
import type { SourceType } from '@/features/sources'

/** A source chunk given to the model. `[1]` in an answer is the first one. */
export type ChatCitation = {
  chunkId: string
  sourceId: string
  sourceTitle: string
  sourceType: SourceType
  page?: number
  excerpt: string
}

export type Conversation = {
  id: string
  workspaceId: string
  title: string | null
  createdAt: string
  updatedAt: string
}

/** A saved message, as the server returns it. */
export type StoredMessage = {
  id: string
  conversationId: string
  role: 'USER' | 'ASSISTANT'
  content: string
  citations: ChatCitation[] | null
  createdAt: string
}

/** Sent by the server at the start of each answer. */
type ChatMetadata = {
  conversationId?: string
  citations?: ChatCitation[]
}

export type ChatMessage = UIMessage<ChatMetadata>
