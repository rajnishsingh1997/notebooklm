/**
 * In-memory store for sources while the sources API is not connected.
 *
 * It starts empty. The mock functions in features/sources/lib/api.ts add to
 * and change this array, so sources last only until the page reloads and are
 * never saved to the database. Delete this file once that `api.ts` calls the
 * real server.
 */
import type { Source } from '@/features/sources/lib/types'

export const mockSources: Source[] = []
