import { getCitedSources, getMessageText } from './messages'
import type { ChatMessage } from './types'

/** Formats a chat as Markdown, with the cited sources under each answer. */
export function chatToMarkdown(title: string, messages: ChatMessage[]): string {
  const sections = messages.map((message) => {
    const text = getMessageText(message)
    const heading = message.role === 'user' ? '## You' : '## Sourcebook'
    const citations = message.metadata?.citations ?? []
    const cited = getCitedSources(text, citations)

    if (cited.length === 0) {
      return `${heading}\n\n${text}`
    }

    // Keep the numbers used in the answer, so [2] can still be looked up.
    const sources = citations
      .map((citation, index) => ({ citation, number: index + 1 }))
      .filter(({ number }) => text.includes(`[${number}]`))
      .map(({ citation, number }) => {
        const page = citation.page ? `, page ${citation.page}` : ''
        return `- [${number}] ${citation.sourceTitle}${page}`
      })
    return `${heading}\n\n${text}\n\n**Sources**\n\n${sources.join('\n')}`
  })

  return `${[`# ${title}`, ...sections].join('\n\n')}\n`
}

export function downloadMarkdown(content: string, title: string) {
  const name = title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
  const url = URL.createObjectURL(
    new Blob([content], { type: 'text/markdown;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = `${name.toLowerCase() || 'chat'}.md`
  link.click()
  URL.revokeObjectURL(url)
}
