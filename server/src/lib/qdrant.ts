/**
 * Qdrant integration for storing and searching embeddings.
 *
 * Requires `QDRANT_URL` in the environment. `QDRANT_API_KEY` is only needed
 * when the Qdrant server has one set, such as Qdrant Cloud.
 */

import { QdrantClient, type Schemas } from "@qdrant/js-client-rest";
import { AppError } from "../types/app-error.js";
import { EMBEDDING_DIMENSIONS, RAG_MIN_SCORE, RAG_TOP_K } from "./ai-config.js";

/** One collection for every user; each search filters by `workspaceId`. */
export const SOURCE_CHUNKS_COLLECTION = "source_chunks";

const SEARCH_UNAVAILABLE = "Search is unavailable right now";

/** Keeps each request well under Qdrant's 32 MB limit. */
const UPSERT_BATCH_SIZE = 200;

let client: QdrantClient | null = null;

/**
 * Returns the shared Qdrant client, creating it on the first call.
 *
 * @throws {AppError} 503 when Qdrant is not configured
 */
export function getQdrantClient(): QdrantClient {
    if (client) {
        return client;
    }

    const url = process.env.QDRANT_URL;

    if (!url) {
        console.error("QDRANT_URL is not set");
        throw new AppError(503, SEARCH_UNAVAILABLE);
    }

    client = new QdrantClient({
        url,
        // Empty locally, where Qdrant runs without a key.
        apiKey: process.env.QDRANT_API_KEY || undefined,
    });
    return client;
}

/**
 * Makes sure the source chunks collection is ready. An existing collection is
 * used as it is, so this is safe to run every time the server starts.
 */
export async function ensureSourceChunksCollection(): Promise<void> {
    const qdrant = getQdrantClient();
    const { exists } = await qdrant.collectionExists(SOURCE_CHUNKS_COLLECTION);

    if (!exists) {
        await qdrant.createCollection(SOURCE_CHUNKS_COLLECTION, {
            vectors: { size: EMBEDDING_DIMENSIONS, distance: "Cosine" },
        });
    }

    // Creating an index that already exists does nothing.
    await qdrant.createPayloadIndex(SOURCE_CHUNKS_COLLECTION, {
        field_name: "workspaceId",
        // Every search is limited to one workspace, so store its vectors together.
        field_schema: { type: "keyword", is_tenant: true },
        wait: true,
    });
    await qdrant.createPayloadIndex(SOURCE_CHUNKS_COLLECTION, {
        field_name: "sourceId",
        field_schema: "keyword",
        wait: true,
    });
}

export type ChunkVector = {
    /** Id of the `SourceChunk` row, reused as the point id. */
    chunkId: string;
    vector: number[];
};

export type ChunkMatch = {
    chunkId: string;
    /** Cosine similarity to the question; higher is closer. */
    score: number;
};

/**
 * Saves a source's embeddings. A chunk that is already stored is replaced.
 *
 * @param workspaceId - Workspace the source belongs to
 * @param sourceId - Source the chunks came from
 * @param chunks - Chunk ids with their embeddings
 * @throws {AppError} 503 when Qdrant is not configured or fails
 */
export async function saveChunkVectors(
    workspaceId: string,
    sourceId: string,
    chunks: ChunkVector[],
): Promise<void> {
    const qdrant = getQdrantClient();

    for (let start = 0; start < chunks.length; start += UPSERT_BATCH_SIZE) {
        await qdrant
            .upsert(SOURCE_CHUNKS_COLLECTION, {
                wait: true,
                points: chunks
                    .slice(start, start + UPSERT_BATCH_SIZE)
                    .map(({ chunkId, vector }) => ({
                        id: chunkId,
                        vector,
                        payload: { workspaceId, sourceId },
                    })),
            })
            .catch((error: unknown) => {
                throw toAppError(error);
            });
    }
}

/**
 * Finds the chunks closest to a question, only within one workspace.
 *
 * @param workspaceId - Workspace to search; check that the user owns it first
 * @param questionVector - Embedding of the question
 * @returns Up to `RAG_TOP_K` chunks scoring at least `RAG_MIN_SCORE`, best first
 * @throws {AppError} 503 when Qdrant is not configured or fails
 */
export async function searchChunkVectors(
    workspaceId: string,
    questionVector: number[],
): Promise<ChunkMatch[]> {
    const { points } = await getQdrantClient()
        .query(SOURCE_CHUNKS_COLLECTION, {
            query: questionVector,
            filter: { must: [{ key: "workspaceId", match: { value: workspaceId } }] },
            limit: RAG_TOP_K,
            score_threshold: RAG_MIN_SCORE,
        })
        .catch((error: unknown) => {
            throw toAppError(error);
        });

    return points.map((point) => ({ chunkId: String(point.id), score: point.score }));
}

/** Deletes every vector of the given sources. Best effort, see `deleteVectors`. */
export async function deleteSourceVectors(sourceIds: string[]): Promise<void> {
    await deleteVectors({ must: [{ key: "sourceId", match: { any: sourceIds } }] });
}

/** Deletes every vector in a workspace. Best effort, see `deleteVectors`. */
export async function deleteWorkspaceVectors(workspaceId: string): Promise<void> {
    await deleteVectors({ must: [{ key: "workspaceId", match: { value: workspaceId } }] });
}

/**
 * A failure is logged but never thrown: the Postgres rows are already gone by
 * then, so leftover vectors only take up space.
 */
async function deleteVectors(filter: Schemas["Filter"]): Promise<void> {
    try {
        await getQdrantClient().delete(SOURCE_CHUNKS_COLLECTION, { wait: true, filter });
    } catch (error) {
        console.error("Could not delete vectors:", JSON.stringify(filter), error);
    }
}

function toAppError(error: unknown): AppError {
    console.error("Qdrant request failed:", error);
    return new AppError(503, SEARCH_UNAVAILABLE);
}
