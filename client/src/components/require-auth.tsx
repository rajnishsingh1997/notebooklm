import { LogInIcon } from 'lucide-react'
import { Outlet } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { authClient, signInWithGoogle } from '@/lib/auth-client'
import { cn } from '@/lib/utils'

type RequireAuthProps = {
  /** Fill the viewport, for routes rendered outside the header/footer layout. */
  fullScreen?: boolean
}

/**
 * Layout route for pages that call the API. The server answers 401 without a
 * session, so show a sign-in prompt instead of rendering the page.
 */
export function RequireAuth({ fullScreen = false }: RequireAuthProps) {
  const { data: session, isPending } = authClient.useSession()
  const frame = cn(
    'flex flex-1 items-center justify-center p-6',
    fullScreen && 'min-h-svh',
  )

  if (isPending) {
    return (
      <div className={frame}>
        <Spinner className="size-6 text-muted-foreground" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className={frame}>
        <Empty className="max-w-md rounded-3xl border bg-card py-16">
          <EmptyHeader>
            <EmptyTitle>Sign in to see your notebooks</EmptyTitle>
            <EmptyDescription>
              Your notebooks and sources are saved to your account.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={signInWithGoogle}>
              <LogInIcon />
              Sign in with Google
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  return <Outlet />
}
