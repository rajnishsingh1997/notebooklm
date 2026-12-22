import { Link } from 'react-router'
import { SettingsIcon } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { workspaceRoutes } from '../lib/routes'
import type { Workspace } from '../lib/types'

type WorkspaceHeaderActionsProps = {
  workspace: Workspace
}

// The chat model picker from the reference lives with the chat feature; add it
// back here once chat is built.
export function WorkspaceHeaderActions({
  workspace,
}: WorkspaceHeaderActionsProps) {
  return (
    <div className="flex items-center gap-2">
      <ThemeToggle />

      <Button
        nativeButton={false}
        variant="ghost"
        size="icon-sm"
        render={<Link to={workspaceRoutes.settings(workspace.id)} />}
      >
        <SettingsIcon />
        <span className="sr-only">Workspace settings</span>
      </Button>
    </div>
  )
}
