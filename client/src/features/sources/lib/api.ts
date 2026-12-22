/**
 * MOCK: these functions use the placeholder data in src/mocks/data.ts instead
 * of the server. Keep the signatures when replacing them with real requests,
 * so the hooks and components do not need to change.
 *
 * New and reprocessed sources move PENDING -> PROCESSING -> READY on a timer,
 * so the status badges and polling in the UI can be seen working.
 */
import { ApiError } from '@/lib/api-error'
import { mockSources, mockWorkspaces } from '@/mocks/data'
import type {
  CreateSourceInput,
  ImportWebsiteInput,
  ImportYoutubeInput,
  Source,
  SourceFilters,
  SourceStatus,
} from './types'

const MOCK_DELAY_MS = 300
const PROCESSING_AFTER_MS = 1_500
const READY_AFTER_MS = 5_000

function delay(ms = MOCK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function assertWorkspace(workspaceId: string) {
  if (!mockWorkspaces.some((workspace) => workspace.id === workspaceId)) {
    throw new ApiError(404, 'Workspace not found')
  }
}

function findIndexOrThrow(workspaceId: string, sourceId: string) {
  const index = mockSources.findIndex(
    (source) => source.id === sourceId && source.workspaceId === workspaceId,
  )

  if (index === -1) {
    throw new ApiError(404, 'Source not found')
  }

  return index
}

function setStatus(sourceId: string, status: SourceStatus) {
  const source = mockSources.find((item) => item.id === sourceId)

  if (!source) {
    return
  }

  source.status = status
  source.updatedAt = new Date().toISOString()

  if (status === 'READY') {
    const length = source.content?.length ?? 0
    source.metadata = {
      ...source.metadata,
      chunkCount: Math.max(1, Math.ceil(length / 800)),
    }
  }
}

function simulateProcessing(sourceId: string) {
  setTimeout(() => setStatus(sourceId, 'PROCESSING'), PROCESSING_AFTER_MS)
  setTimeout(() => setStatus(sourceId, 'READY'), READY_AFTER_MS)
}

function addSource(
  workspaceId: string,
  data: Pick<Source, 'type' | 'title' | 'content' | 'url' | 'metadata'>,
): Source {
  const now = new Date().toISOString()
  const source: Source = {
    id: `src_${crypto.randomUUID()}`,
    workspaceId,
    status: 'PENDING',
    createdAt: now,
    updatedAt: now,
    ...data,
  }

  mockSources.push(source)
  simulateProcessing(source.id)
  return structuredClone(source)
}

function requireText(value: string, message: string) {
  const trimmed = value.trim()

  if (!trimmed) {
    throw new ApiError(400, message)
  }

  return trimmed
}

function parseHttpUrl(value: string) {
  try {
    const url = new URL(value.trim())

    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url
    }
  } catch {
    // Fall through to the error below.
  }

  throw new ApiError(400, 'Enter a valid URL')
}

function parseYoutubeVideoId(value: string) {
  const url = parseHttpUrl(value)

  if (url.hostname === 'youtu.be') {
    return url.pathname.slice(1) || null
  }

  if (url.hostname.endsWith('youtube.com')) {
    return (
      url.searchParams.get('v') ??
      url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1] ??
      null
    )
  }

  return null
}

export async function listSources(
  workspaceId: string,
  filters?: SourceFilters,
): Promise<Source[]> {
  await delay()
  assertWorkspace(workspaceId)

  const query = filters?.q?.trim().toLowerCase()

  return mockSources
    .filter(
      (source) =>
        source.workspaceId === workspaceId &&
        (!filters?.type || source.type === filters.type) &&
        (!filters?.status || source.status === filters.status) &&
        (!query || source.title.toLowerCase().includes(query)),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((source) => structuredClone(source))
}

export async function getSource(
  workspaceId: string,
  sourceId: string,
): Promise<Source> {
  await delay()
  assertWorkspace(workspaceId)
  return structuredClone(mockSources[findIndexOrThrow(workspaceId, sourceId)])
}

export async function createSource(
  workspaceId: string,
  input: CreateSourceInput,
): Promise<Source> {
  await delay()
  assertWorkspace(workspaceId)

  return addSource(workspaceId, {
    type: input.type,
    title: requireText(input.title, 'Title is required'),
    content: requireText(input.content, 'Content is required'),
    url: null,
    metadata: null,
  })
}

export async function importWebsiteSource(
  workspaceId: string,
  input: ImportWebsiteInput,
): Promise<Source> {
  await delay(800)
  assertWorkspace(workspaceId)

  const url = parseHttpUrl(input.url)

  return addSource(workspaceId, {
    type: 'WEBSITE',
    title: input.title?.trim() || url.hostname,
    content: `# ${url.hostname}\n\nScraped page content will appear here once the API is connected.`,
    url: url.toString(),
    metadata: { importedFrom: url.toString() },
  })
}

export async function importYoutubeSource(
  workspaceId: string,
  input: ImportYoutubeInput,
): Promise<Source> {
  await delay(800)
  assertWorkspace(workspaceId)

  requireText(input.url, 'YouTube URL is required')
  const videoId = parseYoutubeVideoId(input.url)

  if (!videoId) {
    throw new ApiError(400, 'Enter a valid YouTube URL')
  }

  return addSource(workspaceId, {
    type: 'YOUTUBE',
    title: input.title?.trim() || `YouTube: ${videoId}`,
    content: 'The video transcript will appear here once the API is connected.',
    url: input.url.trim(),
    metadata: { videoId },
  })
}

export async function uploadPdfSource(
  workspaceId: string,
  file: File,
  title?: string,
): Promise<Source> {
  await delay(800)
  assertWorkspace(workspaceId)

  if (file.type !== 'application/pdf') {
    throw new ApiError(400, 'Only PDF files can be uploaded')
  }

  return addSource(workspaceId, {
    type: 'PDF',
    title: title?.trim() || file.name.replace(/\.pdf$/i, ''),
    content: 'Extracted PDF text will appear here once the API is connected.',
    url: null,
    metadata: {
      // A local link to the chosen file, so "Open PDF" works in the mock.
      fileUrl: URL.createObjectURL(file),
      fileName: file.name,
      fileSize: file.size,
    },
  })
}

export async function deleteSource(
  workspaceId: string,
  sourceId: string,
): Promise<void> {
  await delay()
  assertWorkspace(workspaceId)
  mockSources.splice(findIndexOrThrow(workspaceId, sourceId), 1)
}

/** Matches the server: if any id is missing, nothing is deleted. */
export async function bulkDeleteSources(
  workspaceId: string,
  sourceIds: string[],
): Promise<void> {
  await delay()
  assertWorkspace(workspaceId)

  const uniqueIds = [...new Set(sourceIds)]
  const missing = uniqueIds.filter(
    (id) =>
      !mockSources.some(
        (source) => source.id === id && source.workspaceId === workspaceId,
      ),
  )

  if (missing.length > 0) {
    throw new ApiError(404, `Sources not found: ${missing.join(', ')}`)
  }

  for (let index = mockSources.length - 1; index >= 0; index -= 1) {
    if (uniqueIds.includes(mockSources[index].id)) {
      mockSources.splice(index, 1)
    }
  }
}

function restartProcessing(source: Source) {
  const metadata = { ...source.metadata }
  delete metadata.processingError

  source.status = 'PENDING'
  source.metadata = metadata
  source.updatedAt = new Date().toISOString()
  simulateProcessing(source.id)
}

export async function reprocessSources(
  workspaceId: string,
  sourceIds?: string[],
): Promise<{ reprocessed: number }> {
  await delay()
  assertWorkspace(workspaceId)

  const targets = mockSources.filter(
    (source) =>
      source.workspaceId === workspaceId &&
      source.status === 'FAILED' &&
      (!sourceIds?.length || sourceIds.includes(source.id)),
  )

  targets.forEach(restartProcessing)
  return { reprocessed: targets.length }
}

export async function reprocessSource(
  workspaceId: string,
  sourceId: string,
): Promise<{ reprocessed: boolean }> {
  await delay()
  assertWorkspace(workspaceId)
  restartProcessing(mockSources[findIndexOrThrow(workspaceId, sourceId)])
  return { reprocessed: true }
}

export async function importWebSearchSource(
  workspaceId: string,
  input: { title: string; content: string; url: string },
): Promise<Source> {
  await delay()
  assertWorkspace(workspaceId)

  const url = parseHttpUrl(input.url)

  return addSource(workspaceId, {
    type: 'WEBSITE',
    title: requireText(input.title, 'Title is required'),
    content: requireText(input.content, 'Content is required'),
    url: url.toString(),
    metadata: { importedFrom: 'web-search', sourceUrl: url.toString() },
  })
}
