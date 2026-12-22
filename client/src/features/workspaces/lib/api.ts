/**
 * MOCK: these functions use the placeholder data in src/mocks/data.ts instead
 * of the server. Keep the signatures when replacing them with real requests,
 * so the hooks and components do not need to change.
 */
import { ApiError } from '@/lib/api-error'
import { mockSources, mockWorkspaces } from '@/mocks/data'
import { DEFAULT_WORKSPACE_MODEL } from './constants'
import type {
  CreateWorkspaceInput,
  UpdateWorkspaceInput,
  Workspace,
} from './types'

const MOCK_DELAY_MS = 300

function delay(ms = MOCK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function findIndexOrThrow(id: string) {
  const index = mockWorkspaces.findIndex((workspace) => workspace.id === id)

  if (index === -1) {
    throw new ApiError(404, 'Workspace not found')
  }

  return index
}

export async function listWorkspaces(): Promise<Workspace[]> {
  await delay()
  return [...mockWorkspaces]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((workspace) => ({ ...workspace }))
}

export async function getWorkspace(id: string): Promise<Workspace> {
  await delay()
  return { ...mockWorkspaces[findIndexOrThrow(id)] }
}

export async function createWorkspace(
  input: CreateWorkspaceInput,
): Promise<Workspace> {
  await delay()

  const now = new Date().toISOString()
  const workspace: Workspace = {
    id: `ws_${crypto.randomUUID()}`,
    title: input.title,
    description: input.description ?? null,
    icon: input.icon ?? null,
    defaultModel: input.defaultModel ?? DEFAULT_WORKSPACE_MODEL,
    createdAt: now,
    updatedAt: now,
  }

  mockWorkspaces.push(workspace)
  return { ...workspace }
}

export async function updateWorkspace(
  id: string,
  input: UpdateWorkspaceInput,
): Promise<Workspace> {
  await delay()

  const index = findIndexOrThrow(id)
  const current = mockWorkspaces[index]
  const updated: Workspace = {
    ...current,
    ...(input.title !== undefined && { title: input.title }),
    ...(input.description !== undefined && {
      description: input.description,
    }),
    ...(input.icon !== undefined && { icon: input.icon }),
    ...(input.defaultModel !== undefined && {
      defaultModel: input.defaultModel,
    }),
    updatedAt: new Date().toISOString(),
  }

  mockWorkspaces[index] = updated
  return { ...updated }
}

export async function deleteWorkspace(id: string): Promise<void> {
  await delay()

  mockWorkspaces.splice(findIndexOrThrow(id), 1)

  // The database cascades workspace deletes to its sources; do the same here.
  for (let index = mockSources.length - 1; index >= 0; index -= 1) {
    if (mockSources[index].workspaceId === id) {
      mockSources.splice(index, 1)
    }
  }
}
