import { useMemo } from 'react'
import { code } from '@streamdown/code'
import { Streamdown } from 'streamdown'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { replaceCitations } from '../lib/messages'
import type { ChatCitation } from '../lib/types'
import { CitationPreview } from './citation-preview'

type AnswerBodyProps = {
  workspaceId: string
  text: string
  citations: ChatCitation[]
  isStreaming: boolean
}

const plugins = { code }
const allowedTags = { cite: ['index'] }
const literalTagContent = ['cite']

/** An answer's Markdown, with each `[1]` shown as a citation to hover. */
export function AnswerBody({
  workspaceId,
  text,
  citations,
  isStreaming,
}: AnswerBodyProps) {
  const markdown = replaceCitations(
    text,
    citations,
    (number) => `<cite index="${number}">${number}</cite>`,
  )

  const components = useMemo(
    () => ({
      cite: (props: React.ComponentProps<'cite'>) => {
        // `index` is ours (see allowedTags), so React's types don't know it.
        const number = Number((props as { index?: string }).index)
        const citation = citations[number - 1]
        if (!citation) {
          return null
        }

        return (
          <HoverCard>
            <HoverCardTrigger
              delay={120}
              closeDelay={80}
              render={
                <button
                  type="button"
                  aria-label={`Source ${number}: ${citation.sourceTitle}`}
                  className="mx-0.5 inline-flex h-5 min-w-5 -translate-y-px items-center justify-center rounded-full bg-primary/15 px-1 align-middle text-[10px] font-semibold text-primary transition-colors hover:bg-primary/25"
                />
              }
            >
              {number}
            </HoverCardTrigger>
            <HoverCardContent side="top" align="start" className="w-80">
              <CitationPreview workspaceId={workspaceId} citation={citation} />
            </HoverCardContent>
          </HoverCard>
        )
      },
    }),
    [citations, workspaceId],
  )

  return (
    <Streamdown
      mode={isStreaming ? 'streaming' : 'static'}
      isAnimating={isStreaming}
      plugins={plugins}
      allowedTags={allowedTags}
      literalTagContent={literalTagContent}
      components={components}
      className="min-w-0"
    >
      {markdown}
    </Streamdown>
  )
}
