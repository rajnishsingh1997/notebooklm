import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { ApiError } from '@/lib/api-error'
import {
  deleteConversation,
  listConversations,
  listMessages,
} from '../lib/api'

export function chatKeys(workspaceId: string) {
  return {
    conversations: ['chat', workspaceId, 'conversations'] as const,
    messages: (conversationId: string) =>
      ['chat', workspaceId, 'messages', conversationId] as const,
  }
}

export function useConversations(workspaceId: string) {
  return useQuery({
    queryKey: chatKeys(workspaceId).conversations,
    queryFn: () => listConversations(workspaceId),
  })
}

/**
 * Loads a conversation's messages once, to start the chat with. The open chat
 * then keeps its own messages, so they are never refetched or reused.
 */
export function useStoredMessages(workspaceId: string, conversationId: string) {
  return useQuery({
    queryKey: chatKeys(workspaceId).messages(conversationId),
    queryFn: () => listMessages(workspaceId, conversationId),
    staleTime: Infinity,
    gcTime: 0,
    retry: (failureCount, error) =>
      failureCount < 3 && !(error instanceof ApiError && error.status === 404),
  })
}

export function useDeleteConversation(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (conversationId: string) =>
      deleteConversation(workspaceId, conversationId),
    onError: (error) => {
      toast.add({
        type: 'error',
        title: 'Could not delete chat',
        description:
          error instanceof ApiError ? error.message : 'Please try again.',
      })
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: chatKeys(workspaceId).conversations,
      })
    },
  })
}
