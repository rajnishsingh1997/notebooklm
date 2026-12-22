/**
 * In-memory store for the UI while the API is not connected.
 *
 * It starts empty. The mock `lib/api.ts` files in features/workspaces and
 * features/sources add to and change these arrays, so anything created lasts
 * only until the page reloads and is never saved to the database.
 * Delete this file once those `api.ts` files call the real server.
 */
import type { Source } from '@/features/sources/lib/types'
import type { Workspace } from '@/features/workspaces/lib/types'

export const mockWorkspaces: Workspace[] = []

export const mockSources: Source[] = []
