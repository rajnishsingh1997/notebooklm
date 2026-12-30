import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ThemeToggle } from '@/components/theme-toggle'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useGoogleSignIn } from '@/hooks/use-google-sign-in'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'

type HeaderProps = {
  /** For the inner row, so a page can line it up with its own content. */
  contentClassName?: string
}

export function Header({ contentClassName }: HeaderProps) {
  const queryClient = useQueryClient()
  const { data: session, isPending } = authClient.useSession()
  const { signIn, isStarting } = useGoogleSignIn()
  const user = session?.user

  async function signOut() {
    await authClient.signOut()
    // Drop the signed-out user's cached workspaces and sources.
    queryClient.clear()
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div
        className={cn(
          'flex h-14 items-center justify-between px-4',
          contentClassName,
        )}
      >
        <Link
          to="/"
          className="font-heading text-base font-semibold tracking-tight sm:text-lg"
        >
          Sourcebook
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {isPending ? null : user ? (
            <>
              <Avatar size="sm">
                {user.image ? (
                  <AvatarImage src={user.image} alt="" />
                ) : null}
                <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <span className="hidden text-sm sm:inline">{user.name}</span>
              <Button variant="ghost" onClick={() => void signOut()}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                className="px-1.5 sm:px-2.5"
                onClick={signIn}
                disabled={isStarting}
              >
                Log in
              </Button>
              <Button onClick={signIn} disabled={isStarting}>
                Sign up
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
