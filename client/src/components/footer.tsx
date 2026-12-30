import { cn } from '@/lib/utils'

const currentYear = new Date().getFullYear()

type FooterProps = {
  /** For the inner row, so a page can line it up with its own content. */
  contentClassName?: string
}

export function Footer({ contentClassName }: FooterProps) {
  return (
    <footer className="border-t">
      <div
        className={cn(
          'flex items-center justify-between px-4 py-6 text-sm text-muted-foreground',
          contentClassName,
        )}
      >
        <span className="font-heading font-medium text-foreground">
          Sourcebook
        </span>
        <span>&copy; {currentYear} Sourcebook</span>
      </div>
    </footer>
  )
}
