// Keep in sync with CHAT_MODELS in server/src/validator/workspace.validator.ts.
export const WORKSPACE_MODELS = ['gpt-4o-mini', 'gpt-3.5-turbo'] as const

export type WorkspaceModelId = (typeof WORKSPACE_MODELS)[number]

export const DEFAULT_WORKSPACE_MODEL: WorkspaceModelId = 'gpt-4o-mini'

export const WORKSPACE_MODEL_LABELS: Record<WorkspaceModelId, string> = {
  'gpt-4o-mini': 'GPT-4o mini',
  'gpt-3.5-turbo': 'GPT-3.5 Turbo',
}

export function isWorkspaceModel(value: string): value is WorkspaceModelId {
  return (WORKSPACE_MODELS as readonly string[]).includes(value)
}
