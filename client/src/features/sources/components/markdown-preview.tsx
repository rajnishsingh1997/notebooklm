import { StreamdownContent } from '@/components/markdown/streamdown-content'

export function MarkdownPreview({ content }: { content: string }) {
  return (
    <div className="max-h-[70vh] overflow-auto rounded-2xl border bg-muted/30 p-4">
      <StreamdownContent content={content} mode="static" />
    </div>
  )
}
