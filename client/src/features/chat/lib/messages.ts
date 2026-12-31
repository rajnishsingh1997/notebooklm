import type { ChatCitation, ChatMessage, StoredMessage } from './types'

export function getMessageText(message: ChatMessage): string {
  return message.parts
    .map((part) => (part.type === 'text' ? part.text : ''))
    .join('')
}

export function toChatMessage(message: StoredMessage): ChatMessage {
  return {
    id: message.id,
    role: message.role === 'USER' ? 'user' : 'assistant',
    parts: [{ type: 'text', text: message.content }],
    metadata: { citations: message.citations ?? [] },
  }
}

/** Code blocks and inline code, where `[1]` is code and not a citation. */
const CODE = /(```[\s\S]*?(?:```|$)|`[^`\n]*`)/

/** Replaces each `[1]` outside code that has a matching citation. */
export function replaceCitations(
  text: string,
  citations: ChatCitation[],
  replace: (number: number) => string,
): string {
  return text
    .split(CODE)
    .map((part, index) =>
      // split() puts the code, which CODE captures, at the odd positions.
      index % 2 === 1
        ? part
        : part.replace(/\[(\d+)\](?!\()/g, (match, digits: string) =>
            citations[Number(digits) - 1] ? replace(Number(digits)) : match,
          ),
    )
    .join('')
}

export type CitedSource = {
  /** The first cited chunk of the source. */
  citation: ChatCitation
  pages: number[]
}

/** The sources an answer really cites, each once, with their cited pages. */
export function getCitedSources(
  text: string,
  citations: ChatCitation[],
): CitedSource[] {
  const sources = new Map<string, CitedSource>()

  replaceCitations(text, citations, (number) => {
    const citation = citations[number - 1]
    const source = sources.get(citation.sourceId) ?? { citation, pages: [] }
    if (citation.page && !source.pages.includes(citation.page)) {
      source.pages.push(citation.page)
      source.pages.sort((a, b) => a - b)
    }
    sources.set(citation.sourceId, source)
    return ''
  })

  return [...sources.values()]
}
