import { apiFetch } from '@/lib/api'
import { ApiError } from '@/lib/api-error'
import { SERVER_URL } from '@/lib/auth-client'
import type {
  CreateSourceInput,
  ImportWebsiteInput,
  ImportYoutubeInput,
  Source,
  SourceFilters,
  SourceListItem,
} from './types'

function sourcesPath(workspaceId: string) {
  return `/api/workspaces/${encodeURIComponent(workspaceId)}/sources`
}

function sourcePath(workspaceId: string, sourceId: string) {
  return `${sourcesPath(workspaceId)}/${encodeURIComponent(sourceId)}`
}

/**
 * Lists a workspace's sources, newest first. List items leave out `content`
 * and `metadata`; load a single source with `getSource` for those.
 */
export function listSources(
  workspaceId: string,
  filters?: SourceFilters,
): Promise<SourceListItem[]> {
  const params = new URLSearchParams()

  if (filters?.q) params.set('q', filters.q)
  if (filters?.type) params.set('type', filters.type)
  if (filters?.status) params.set('status', filters.status)

  const query = params.toString()
  return apiFetch<SourceListItem[]>(
    `${sourcesPath(workspaceId)}${query ? `?${query}` : ''}`,
  )
}

export function getSource(
  workspaceId: string,
  sourceId: string,
): Promise<Source> {
  return apiFetch<Source>(sourcePath(workspaceId, sourceId))
}

export function createSource(
  workspaceId: string,
  input: CreateSourceInput,
): Promise<Source> {
  return apiFetch<Source>(sourcesPath(workspaceId), {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function importWebsiteSource(
  workspaceId: string,
  input: ImportWebsiteInput,
): Promise<Source> {
  return apiFetch<Source>(`${sourcesPath(workspaceId)}/import/website`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function importYoutubeSource(
  workspaceId: string,
  input: ImportYoutubeInput,
): Promise<Source> {
  return apiFetch<Source>(`${sourcesPath(workspaceId)}/import/youtube`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/** Sends the PDF as multipart form data; the browser sets the boundary header. */
export function uploadPdfSource(
  workspaceId: string,
  file: File,
  title?: string,
): Promise<Source> {
  const form = new FormData()
  form.append('file', file)

  if (title?.trim()) {
    form.append('title', title.trim())
  }

  return apiFetch<Source>(`${sourcesPath(workspaceId)}/upload`, {
    method: 'POST',
    body: form,
  })
}

/**
 * Link that opens a source's stored file (a PDF). The server checks access
 * with the session cookie and redirects to a short-lived Cloudinary URL, so
 * use it as a plain `<a href>` rather than fetching it.
 */
export function getSourceFileUrl(workspaceId: string, sourceId: string) {
  return `${SERVER_URL}${sourcePath(workspaceId, sourceId)}/file`
}

export function deleteSource(
  workspaceId: string,
  sourceId: string,
): Promise<void> {
  return apiFetch<void>(sourcePath(workspaceId, sourceId), {
    method: 'DELETE',
  })
}

/** All-or-nothing on the server: if any id is missing, nothing is deleted. */
export function bulkDeleteSources(
  workspaceId: string,
  sourceIds: string[],
): Promise<void> {
  return apiFetch<void>(`${sourcesPath(workspaceId)}/bulk-delete`, {
    method: 'POST',
    body: JSON.stringify({ sourceIds }),
  })
}

/*
 * The server has no endpoints for these yet: sources are not processed, so
 * none can fail and need reprocessing, and web search import is not built.
 * They reject with a clear message until those endpoints exist.
 */
function notAvailable(feature: string): never {
  throw new ApiError(501, `${feature} is not available yet`)
}

export async function reprocessSources(
  _workspaceId: string,
  _sourceIds?: string[],
): Promise<{ reprocessed: number }> {
  return notAvailable('Reprocessing sources')
}

export async function reprocessSource(
  _workspaceId: string,
  _sourceId: string,
): Promise<{ reprocessed: boolean }> {
  return notAvailable('Reprocessing sources')
}

export async function importWebSearchSource(
  _workspaceId: string,
  _input: { title: string; content: string; url: string },
): Promise<Source> {
  return notAvailable('Importing web search results')
}
