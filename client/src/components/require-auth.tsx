import { Navigate, Outlet } from 'react-router'
import { Spinner } from '@/components/ui/spinner'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'

type RequireAuthProps = {
  /** Fill the viewport, for routes rendered outside the header/footer layout. */
  fullScreen?: boolean
}

/**
 * Layout route for pages that call the API. The server answers 401 without a
 * session, so send signed-out visitors to the intro page, where they can sign in.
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
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
