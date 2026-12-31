import { DefaultChatTransport } from 'ai'
import { apiFetch, toApiError } from '@/lib/api'
import { SERVER_URL } from '@/lib/auth-client'
import { getMessageText } from './messages'
import type { ChatMessage, Conversation, StoredMessage } from './types'

function conversationsPath(workspaceId: string) {
  return `/api/workspaces/${workspaceId}/conversations`
}

export function listConversations(
  workspaceId: string,
): Promise<Conversation[]> {
  return apiFetch<Conversation[]>(conversationsPath(workspaceId))
}

export function listMessages(
  workspaceId: string,
  conversationId: string,
): Promise<StoredMessage[]> {
  return apiFetch<StoredMessage[]>(
    `${conversationsPath(workspaceId)}/${conversationId}/messages`,
  )
}

export function deleteConversation(
  workspaceId: string,
  conversationId: string,
): Promise<void> {
  return apiFetch<void>(`${conversationsPath(workspaceId)}/${conversationId}`, {
    method: 'DELETE',
  })
}

/**
 * Sends only the new question; the server reads earlier messages itself.
 * `useChat` keeps the first transport it gets, so the conversation and model
 * are passed as `body` with each message instead.
 */
export function createChatTransport(workspaceId: string) {
  return new DefaultChatTransport<ChatMessage>({
    api: `${SERVER_URL}/api/workspaces/${workspaceId}/chat`,
    credentials: 'include',
    prepareSendMessagesRequest: ({ messages, body }) => {
      const question = messages.findLast((message) => message.role === 'user')
      return {
        body: { ...body, message: question ? getMessageText(question) : '' },
      }
    },
    fetch: async (url, init) => {
      const response = await fetch(url, init)
      if (!response.ok) {
        throw await toApiError(response)
      }
      return response
    },
  })
}
