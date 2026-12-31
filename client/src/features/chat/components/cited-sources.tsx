import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { sourceRoutes, SourceTypeIcon } from '@/features/sources'
import { getCitedSources } from '../lib/messages'
import type { ChatCitation } from '../lib/types'

type CitedSourcesProps = {
  workspaceId: string
  text: string
  citations: ChatCitation[]
}

/** Links to the sources an answer cites, shown under it. */
export function CitedSources({
  workspaceId,
  text,
  citations,
}: CitedSourcesProps) {
  const sources = getCitedSources(text, citations)

  if (sources.length === 0) {
    return null
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted-foreground">Sources</span>
      {sources.map(({ citation, pages }) => (
        <Button
          key={citation.sourceId}
          nativeButton={false}
          variant="outline"
          size="sm"
          className="max-w-64"
          render={
            <Link to={sourceRoutes.detail(workspaceId, citation.sourceId)} />
          }
        >
          <SourceTypeIcon type={citation.sourceType} />
          <span className="truncate">{citation.sourceTitle}</span>
          {pages.length > 0 ? (
            <span className="shrink-0 text-muted-foreground">
              p. {pages.join(', ')}
            </span>
          ) : null}
        </Button>
      ))}
    </div>
  )
}
