import { GraduationCapIcon } from 'lucide-react'
import { useParams } from 'react-router'
import { WorkspaceChat } from '@/features/chat'
import { SourceDetail, SourceLibrary } from '@/features/sources'
import {
  WorkspacePlaceholder,
  WorkspaceSettingsForm,
} from '@/features/workspaces'
import { useWorkspaceContext } from './use-workspace-context'

export function WorkspaceChatPage() {
  const workspace = useWorkspaceContext()

  return (
    <WorkspaceChat
      key={workspace.id}
      workspaceId={workspace.id}
      defaultModel={workspace.defaultModel}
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
