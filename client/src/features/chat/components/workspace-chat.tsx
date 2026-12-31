import { useCallback, useState } from 'react'
import { MessageSquarePlusIcon, Trash2Icon } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DEFAULT_WORKSPACE_MODEL,
  isWorkspaceModel,
  WORKSPACE_MODEL_LABELS,
  WORKSPACE_MODELS,
} from '@/features/workspaces/lib/constants'
import { ApiError } from '@/lib/api-error'
import {
  useConversations,
  useDeleteConversation,
  useStoredMessages,
} from '../hooks/use-conversations'
import { toChatMessage } from '../lib/messages'
import { ChatThread } from './chat-thread'
import { DeleteChatDialog } from './delete-chat-dialog'

const NEW_CHAT = 'new'

type WorkspaceChatProps = {
  workspaceId: string
  defaultModel: string
}

/**
 * The chat page. The open conversation is in the URL (`?chat=<id>`), so it is
 * still open after a refresh; without one, it is a new chat.
 */
export function WorkspaceChat({
  workspaceId,
  defaultModel,
}: WorkspaceChatProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const conversationId = searchParams.get('chat')

  // A new chat gets its id after the first answer. `newChat` remembers that
  // they are the same chat, so it stays on screen instead of loading again.
  const [newChat, setNewChat] = useState<{ key: number; id: string | null }>({
    key: 0,
    id: null,
  })
  const isNewChat = !conversationId || conversationId === newChat.id

  const [model, setModel] = useState(
    isWorkspaceModel(defaultModel) ? defaultModel : DEFAULT_WORKSPACE_MODEL,
  )
  const [deleteOpen, setDeleteOpen] = useState(false)

  const { data: conversations = [] } = useConversations(workspaceId)
  const deleteChat = useDeleteConversation(workspaceId)
  const title =
    conversations.find(({ id }) => id === conversationId)?.title ?? 'New chat'

  function openChat(id: string | null) {
    setNewChat(({ key }) => ({ key: key + 1, id: null }))
    setSearchParams(id ? { chat: id } : {})
  }

  const handleCreated = useCallback(
    (id: string) => {
      setNewChat(({ key }) => ({ key, id }))
      setSearchParams({ chat: id }, { replace: true })
    },
    [setSearchParams],
  )

  const threadProps = {
    workspaceId,
    conversationId,
    title,
    model,
    onConversationCreated: handleCreated,
  }

  return (
    // Full height below the 3.5rem workspace header, so only messages scroll.
    <div className="flex h-[calc(100svh-3.5rem)] min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b px-4 py-2">
        <Select
          value={conversationId ?? NEW_CHAT}
          onValueChange={(value) =>
            openChat(value === NEW_CHAT ? null : value)
          }
        >
          <SelectTrigger aria-label="Conversation" className="max-w-sm flex-1">
            <SelectValue>
              <span className="truncate">{title}</span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NEW_CHAT}>New chat</SelectItem>
            {conversations.map((conversation) => (
              <SelectItem key={conversation.id} value={conversation.id}>
                {conversation.title ?? 'Untitled chat'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button variant="outline" size="sm" onClick={() => openChat(null)}>
          <MessageSquarePlusIcon />
          New
        </Button>

        {conversationId ? (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2Icon />
            <span className="sr-only">Delete chat</span>
          </Button>
        ) : null}

        <Select
          value={model}
          onValueChange={(value) => {
            if (value && isWorkspaceModel(value)) {
              setModel(value)
            }
          }}
        >
          <SelectTrigger aria-label="Model" className="ml-auto">
            <SelectValue>{WORKSPACE_MODEL_LABELS[model]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {WORKSPACE_MODELS.map((id) => (
              <SelectItem key={id} value={id}>
                {WORKSPACE_MODEL_LABELS[id]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isNewChat ? (
        <ChatThread
          key={`${NEW_CHAT}-${newChat.key}`}
          {...threadProps}
          initialMessages={[]}
        />
      ) : (
        <SavedChat
          key={conversationId}
          {...threadProps}
          conversationId={conversationId}
          onNewChat={() => openChat(null)}
        />
      )}

      <DeleteChatDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={title}
        isPending={deleteChat.isPending}
        onConfirm={() => {
          if (conversationId) {
            deleteChat.mutate(conversationId, {
              onSuccess: () => {
                setDeleteOpen(false)
                openChat(null)
              },
            })
          }
        }}
      />
    </div>
  )
}

type SavedChatProps = Omit<
  React.ComponentProps<typeof ChatThread>,
  'initialMessages' | 'conversationId'
> & { conversationId: string; onNewChat: () => void }

/** Loads a saved conversation, then shows it. */
function SavedChat({ onNewChat, ...props }: SavedChatProps) {
  const { data, error } = useStoredMessages(
    props.workspaceId,
    props.conversationId,
  )

  if (data) {
    return <ChatThread {...props} initialMessages={data.map(toChatMessage)} />
  }

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="font-medium">
          {notFound ? 'Chat not found' : 'Could not load this chat'}
        </p>
        <Button variant="outline" onClick={onNewChat}>
          Start a new chat
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6">
      <Skeleton className="ml-auto h-10 w-1/2" />
      <Skeleton className="h-24 w-full" />
    </div>
  )
}
