import { GraduationCapIcon, MessageSquareIcon } from 'lucide-react'
import { useParams } from 'react-router'
import { SourceDetail, SourceLibrary } from '@/features/sources'
import {
  WorkspacePlaceholder,
  WorkspaceSettingsForm,
} from '@/features/workspaces'
import { useWorkspaceContext } from './use-workspace-context'

export function WorkspaceChatPage() {
  return (
    <WorkspacePlaceholder
      icon={MessageSquareIcon}
      title="Chat is coming soon"
      description="Ask questions grounded in this notebook's sources. For now, add and manage sources from the sidebar."
    />
  )
}

export function WorkspaceLearnPage() {
  return (
    <WorkspacePlaceholder
      icon={GraduationCapIcon}
      title="Learn is coming soon"
      description="Flashcards, quizzes, mind maps and summaries generated from your sources."
    />
  )
}

export function WorkspaceSourcesPage() {
  const workspace = useWorkspaceContext()

  return <SourceLibrary workspaceId={workspace.id} />
}

export function SourceDetailPage() {
  const workspace = useWorkspaceContext()
  const { sourceId = '' } = useParams()

  return <SourceDetail workspaceId={workspace.id} sourceId={sourceId} />
}

export function WorkspaceSettingsPage() {
  const workspace = useWorkspaceContext()

  return <WorkspaceSettingsForm key={workspace.id} workspace={workspace} />
}
