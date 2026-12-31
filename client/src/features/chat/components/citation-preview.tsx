import { ExternalLinkIcon } from 'lucide-react'
import { Link } from 'react-router'
import {
  SOURCE_TYPE_LABELS,
  sourceRoutes,
  SourceTypeIcon,
} from '@/features/sources'
import type { ChatCitation } from '../lib/types'

type CitationPreviewProps = {
  workspaceId: string
  citation: ChatCitation
}

/** Hover card content: which source a citation points to, and what it says. */
export function CitationPreview({
  workspaceId,
  citation,
}: CitationPreviewProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2">
        <SourceTypeIcon type={citation.sourceType} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{citation.sourceTitle}</p>
          <p className="text-xs text-muted-foreground">
            {SOURCE_TYPE_LABELS[citation.sourceType]}
            {citation.page ? ` · Page ${citation.page}` : null}
          </p>
        </div>
      </div>
      <p className="line-clamp-5 text-xs leading-relaxed text-muted-foreground">
        {citation.excerpt}
      </p>
      <Link
        to={sourceRoutes.detail(workspaceId, citation.sourceId)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
      >
        <ExternalLinkIcon className="size-3" />
        Open source
      </Link>
    </div>
  )
}
