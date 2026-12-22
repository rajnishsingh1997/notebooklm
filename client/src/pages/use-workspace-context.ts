import { useOutletContext } from 'react-router'
import type { Workspace } from '@/features/workspaces'

/** The workspace loaded by WorkspaceLayout, for pages under /workspace/:id. */
export function useWorkspaceContext() {
  return useOutletContext<Workspace>()
}
