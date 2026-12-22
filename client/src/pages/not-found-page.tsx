import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { workspaceRoutes } from '@/features/workspaces'

export function NotFoundPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="font-medium">Page not found</p>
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
