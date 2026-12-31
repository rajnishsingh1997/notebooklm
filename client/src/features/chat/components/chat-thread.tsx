import { useEffect, useState } from 'react'
import { useChat } from '@ai-sdk/react'
import { useQueryClient } from '@tanstack/react-query'
import { DownloadIcon, MessageSquareIcon, RefreshCwIcon } from 'lucide-react'
import { Bubble, BubbleContent } from '@/components/ui/bubble'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Message, MessageContent, MessageFooter } from '@/components/ui/message'
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@/components/ui/message-scroller'
import { Spinner } from '@/components/ui/spinner'
import { ApiError } from '@/lib/api-error'
import { chatKeys } from '../hooks/use-conversations'
import { createChatTransport } from '../lib/api'
import { chatToMarkdown, downloadMarkdown } from '../lib/export-chat'
import { getMessageText } from '../lib/messages'
import type { ChatMessage } from '../lib/types'
import { AnswerBody } from './answer-body'
import { ChatComposer } from './chat-composer'
import { CitedSources } from './cited-sources'

type ChatThreadProps = {
  workspaceId: string
  /** `null` until the first answer of a new chat is saved. */
  conversationId: string | null
  title: string
  model: string
  initialMessages: ChatMessage[]
  onConversationCreated: (conversationId: string) => void
}

/** The messages of one conversation, and the box to ask the next question. */
export function ChatThread({
  workspaceId,
  conversationId,
  title,
  model,
  initialMessages,
  onConversationCreated,
}: ChatThreadProps) {
  const queryClient = useQueryClient()
  const [transport] = useState(() => createChatTransport(workspaceId))
  const { messages, sendMessage, regenerate, status, error } =
    useChat<ChatMessage>({
      transport,
      messages: initialMessages,
      onFinish: () => {
        void queryClient.invalidateQueries({
          queryKey: chatKeys(workspaceId).conversations,
        })
      },
    })

  const isAnswering = status === 'submitted' || status === 'streaming'
  const lastMessage = messages.at(-1)
  const requestOptions = {
    body: { conversationId: conversationId ?? undefined, model },
  }

  // The server only saves a finished answer, so wait for `ready`. In an effect,
  // so leaving a chat while it answers does not bring the user back to it.
  const createdId =
    !conversationId && status === 'ready'
      ? lastMessage?.metadata?.conversationId
      : undefined
  useEffect(() => {
    if (createdId) {
      onConversationCreated(createdId)
    }
  }, [createdId, onConversationCreated])

  return (
    <>
      <MessageScrollerProvider>
        <MessageScroller className="flex-1">
          <MessageScrollerViewport>
            <MessageScrollerContent className="mx-auto w-full max-w-3xl px-4 py-6">
              {messages.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <MessageSquareIcon />
                    </EmptyMedia>
                    <EmptyTitle>Chat with your sources</EmptyTitle>
                    <EmptyDescription>
                      Ask a question about this notebook. Answers show which
                      sources they come from.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : null}

              {messages.map((message) => {
                const text = getMessageText(message)
                const citations = message.metadata?.citations ?? []

                if (message.role === 'user') {
                  return (
                    <MessageScrollerItem key={message.id} scrollAnchor>
                      <Message align="end">
                        <MessageContent>
                          <Bubble align="end">
                            <BubbleContent className="whitespace-pre-wrap">
                              {text}
                            </BubbleContent>
                          </Bubble>
                        </MessageContent>
                      </Message>
                    </MessageScrollerItem>
                  )
                }

                // Nothing to show until the first words arrive.
                if (!text) {
                  return null
                }

                return (
                  <MessageScrollerItem key={message.id}>
                    <Message>
                      <MessageContent>
                        <Bubble variant="ghost">
                          <BubbleContent>
                            <AnswerBody
                              workspaceId={workspaceId}
                              text={text}
                              citations={citations}
                              isStreaming={
                                isAnswering && message.id === lastMessage?.id
                              }
                            />
                          </BubbleContent>
                        </Bubble>
                        <MessageFooter>
                          <CitedSources
                            workspaceId={workspaceId}
                            text={text}
                            citations={citations}
                          />
                        </MessageFooter>
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                )
              })}

              {isAnswering &&
              (lastMessage?.role === 'user' ||
                (lastMessage && !getMessageText(lastMessage))) ? (
                <div
                  role="status"
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <Spinner />
                  Searching your sources…
                </div>
              ) : null}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-center gap-3 border-t bg-destructive/5 px-4 py-2 text-sm text-destructive"
        >
          {getErrorText(error)}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void regenerate(requestOptions)}
          >
            <RefreshCwIcon />
            Try again
          </Button>
        </div>
      ) : null}

      {lastMessage?.role === 'assistant' && !isAnswering ? (
        <div className="mx-auto flex w-full max-w-3xl justify-end px-4 pb-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              downloadMarkdown(chatToMarkdown(title, messages), title)
            }
          >
            <DownloadIcon />
            Export
          </Button>
        </div>
      ) : null}

      <ChatComposer
        isAnswering={isAnswering}
        onSubmit={(text) => void sendMessage({ text }, requestOptions)}
      />
    </>
  )
}

function getErrorText(error: Error) {
  // fetch() throws a TypeError when the server cannot be reached.
  return error instanceof ApiError || !(error instanceof TypeError)
    ? error.message
    : 'Could not reach the server.'
}
