import type { LucideIcon } from 'lucide-react'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'

type WorkspacePlaceholderProps = {
  icon: LucideIcon
  title?: string
  description?: string
}

/** Stand-in for workspace sections that are not built yet (Chat, Learn). */
export function WorkspacePlaceholder({
  icon: Icon,
  title,
  description,
}: WorkspacePlaceholderProps) {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Empty className="max-w-md rounded-3xl border border-dashed bg-muted/20 py-16">
        <EmptyHeader>
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-muted">
            <Icon className="size-5 text-muted-foreground" />
          </div>
          {title ? <EmptyTitle>{title}</EmptyTitle> : null}
          {description ? (
            <EmptyDescription>{description}</EmptyDescription>
          ) : null}
        </EmptyHeader>
      </Empty>
    </div>
  )
}
