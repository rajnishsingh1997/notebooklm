import { Link, Outlet, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useWorkspace,
  WorkspaceShell,
  workspaceRoutes,
} from '@/features/workspaces'
import { ApiError } from '@/lib/api-error'

/**
 * Loads the workspace for every /workspace/:id/* page and wraps them in the
 * sidebar shell. Child pages read the workspace with useWorkspaceContext().
 */
export function WorkspaceLayout() {
  const { id = '' } = useParams()
  const { data: workspace, isLoading, error } = useWorkspace(id)

  if (isLoading) {
    return (
      <div className="flex min-h-svh">
        <Skeleton className="hidden w-64 rounded-none md:block" />
        <div className="flex flex-1 flex-col gap-4 p-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    )
  }

  if (!workspace) {
    const notFound = error instanceof ApiError && error.status === 404

    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="font-medium">
          {notFound ? 'Workspace not found' : 'Could not load workspace'}
        </p>
        <Button
          nativeButton={false}
          variant="outline"
          render={<Link to={workspaceRoutes.list} />}
        >
          Back to notebooks
        </Button>
      </div>
    )
  }

  return (
    <WorkspaceShell workspace={workspace}>
      <Outlet context={workspace} />
    </WorkspaceShell>
  )
}
