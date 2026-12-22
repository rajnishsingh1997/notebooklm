import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  DEFAULT_WORKSPACE_MODEL,
  isWorkspaceModel,
  WORKSPACE_MODEL_LABELS,
  WORKSPACE_MODELS,
  type WorkspaceModelId,
} from '../lib/constants'
import { useDeleteWorkspace, useUpdateWorkspace } from '../hooks/use-workspaces'
import type { Workspace } from '../lib/types'
import { workspaceRoutes } from '../lib/routes'
import { DeleteWorkspaceDialog } from './delete-workspace-dialog'

type WorkspaceSettingsFormProps = {
  workspace: Workspace
}

export function WorkspaceSettingsForm({
  workspace,
}: WorkspaceSettingsFormProps) {
  const navigate = useNavigate()
  const updateWorkspace = useUpdateWorkspace(workspace.id)
  const deleteWorkspace = useDeleteWorkspace()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [title, setTitle] = useState(workspace.title)
  const [description, setDescription] = useState(workspace.description ?? '')
  const [icon, setIcon] = useState(workspace.icon ?? '')
  const [defaultModel, setDefaultModel] = useState<WorkspaceModelId>(
    isWorkspaceModel(workspace.defaultModel)
      ? workspace.defaultModel
      : DEFAULT_WORKSPACE_MODEL,
  )

  async function handleSave(event: React.FormEvent) {
    event.preventDefault()

    await updateWorkspace.mutateAsync({
      title: title.trim(),
      description: description.trim() || undefined,
      icon: icon.trim() || undefined,
      defaultModel,
    })
  }

  async function handleDelete() {
    await deleteWorkspace.mutateAsync(workspace.id)
    navigate(workspaceRoutes.list)
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-8 p-6 md:p-8">
      <div>
        <h2 className="font-heading text-xl font-semibold">
          Workspace settings
        </h2>
        <p className="text-sm text-muted-foreground">
          Manage this workspace&apos;s details and defaults.
        </p>
      </div>

      <form onSubmit={(event) => void handleSave(event)} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="icon">Icon</Label>
          <Input
            id="icon"
            value={icon}
            onChange={(event) => setIcon(event.target.value)}
            placeholder="📚"
            maxLength={8}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="defaultModel">Default chat model</Label>
          <Select
            items={WORKSPACE_MODEL_LABELS}
            value={defaultModel}
            onValueChange={(value) =>
              setDefaultModel(value as WorkspaceModelId)
            }
          >
            <SelectTrigger id="defaultModel">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WORKSPACE_MODELS.map((model) => (
                <SelectItem key={model} value={model}>
                  {WORKSPACE_MODEL_LABELS[model]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button type="submit" disabled={updateWorkspace.isPending}>
          Save changes
        </Button>
      </form>

      <div className="rounded-xl border border-destructive/30 p-4">
        <h3 className="font-medium text-destructive">Danger zone</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Deleting this workspace removes all sources, conversations, and
          indexed vectors permanently.
        </p>
        <Button
          type="button"
          variant="destructive"
          className="mt-4"
          onClick={() => setDeleteOpen(true)}
        >
          Delete workspace
        </Button>
      </div>

      <DeleteWorkspaceDialog
        workspace={workspace}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDelete}
        isPending={deleteWorkspace.isPending}
      />
    </div>
  )
}
