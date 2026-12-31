import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { ApiError } from '@/lib/api-error'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import {
  bulkDeleteSources,
  createSource,
  deleteSource,
  getSource,
  importWebsiteSource,
  importWebSearchSource,
  importYoutubeSource,
  listSources,
  reprocessSources,
  uploadPdfSource,
} from '../lib/api'
import type {
  CreateSourceInput,
  ImportWebsiteInput,
  ImportYoutubeInput,
  SourceFilters,
  SourceStatus,
} from '../lib/types'

const STATUS_POLL_INTERVAL_MS = 3000

/**
 * How often to refetch so status changes show up without a page refresh.
 * Polls only while a source is waiting or being processed. A client error,
 * such as 404 for a deleted source, also stops it; an outage does not.
 */
function statusPollInterval(
  sources: { status: SourceStatus }[] | undefined,
  error: Error | null,
): number | false {
  if (error instanceof ApiError && error.status < 500) {
    return false
  }

  const isUnfinished = sources?.some(
    ({ status }) => status === 'PENDING' || status === 'PROCESSING',
  )
  return isUnfinished ? STATUS_POLL_INTERVAL_MS : false
}

export function sourceKeys(workspaceId: string) {
  return {
    all: ['sources', workspaceId] as const,
    list: (filters?: SourceFilters) =>
      ['sources', workspaceId, 'list', filters ?? {}] as const,
    detail: (sourceId: string) => ['sources', workspaceId, sourceId] as const,
  }
}

export function useSources(workspaceId: string, filters: SourceFilters = {}) {
  const debouncedQuery = useDebouncedValue(filters.q ?? '', 300)
  const queryFilters: SourceFilters = {
    ...filters,
    q: debouncedQuery || undefined,
  }

  return useQuery({
    queryKey: sourceKeys(workspaceId).list(queryFilters),
    queryFn: () => listSources(workspaceId, queryFilters),
    refetchInterval: ({ state }) => statusPollInterval(state.data, state.error),
  })
}

export function useSource(workspaceId: string, sourceId: string) {
  return useQuery({
    queryKey: sourceKeys(workspaceId).detail(sourceId),
    queryFn: () => getSource(workspaceId, sourceId),
    refetchInterval: ({ state }) =>
      statusPollInterval(state.data && [state.data], state.error),
    retry: (failureCount, error) =>
      failureCount < 3 && !(error instanceof ApiError && error.status === 404),
  })
}

export function useCreateSource(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateSourceInput) => createSource(workspaceId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: sourceKeys(workspaceId).all,
      })
    },
  })
}

export function useUploadPdfSource(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ file, title }: { file: File; title?: string }) =>
      uploadPdfSource(workspaceId, file, title),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: sourceKeys(workspaceId).all,
      })
    },
  })
}

export function useImportWebsiteSource(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: ImportWebsiteInput) =>
      importWebsiteSource(workspaceId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: sourceKeys(workspaceId).all,
      })
    },
  })
}

export function useImportYoutubeSource(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: ImportYoutubeInput) =>
      importYoutubeSource(workspaceId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: sourceKeys(workspaceId).all,
      })
    },
  })
}

export function useDeleteSource(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sourceId: string) => deleteSource(workspaceId, sourceId),
    onSuccess: (_, sourceId) => {
      queryClient.removeQueries({
        queryKey: sourceKeys(workspaceId).detail(sourceId),
      })
      void queryClient.invalidateQueries({
        queryKey: sourceKeys(workspaceId).all,
      })
    },
  })
}

export function useBulkDeleteSources(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sourceIds: string[]) =>
      bulkDeleteSources(workspaceId, sourceIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: sourceKeys(workspaceId).all,
      })
    },
  })
}

/** Pass source ids to retry only those, or `undefined` for every failed source. */
export function useReprocessSources(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sourceIds?: string[]) =>
      reprocessSources(workspaceId, sourceIds),
    onError: (error) => {
      toast.add({
        type: 'error',
        title: 'Could not reprocess',
        description:
          error instanceof ApiError ? error.message : 'Please try again.',
      })
    },
    // Also after an error, because some sources may have been restarted.
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: sourceKeys(workspaceId).all,
      })
    },
  })
}

export function useImportWebSearchSource(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: { title: string; content: string; url: string }) =>
      importWebSearchSource(workspaceId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: sourceKeys(workspaceId).all,
      })
    },
  })
}
