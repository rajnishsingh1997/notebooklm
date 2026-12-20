import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="flex h-14 items-center justify-between px-4">
        <a
          href="/"
          className="font-heading text-base font-semibold tracking-tight sm:text-lg"
        >
          Sourcebook
        </a>

        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <Button variant="ghost" className="px-1.5 sm:px-2.5">
            Log in
          </Button>
          <Button>Sign up</Button>
        </div>
      </div>
    </header>
  )
}
