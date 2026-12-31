import type { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/db.js";

export const sourceChunkSelect = {
    id: true,
    sourceId: true,
    index: true,
    content: true,
    tokenCount: true,
    metadata: true,
    createdAt: true,
} as const;

export type SourceChunkRecord = Prisma.SourceChunkGetPayload<{
    select: typeof sourceChunkSelect;
}>;

export type CreateSourceChunkData = {
    sourceId: string;
    index: number;
    content: string;
    tokenCount?: number | null;
    metadata?: Prisma.InputJsonValue;
};

export function deleteChunksBySourceId(sourceId: string) {
    return prisma.sourceChunk.deleteMany({
        where: { sourceId },
    });
}

/** Saves all chunks in one statement, which stays fast for large sources. */
export function createSourceChunks(chunks: CreateSourceChunkData[]) {
    return prisma.sourceChunk.createManyAndReturn({
        data: chunks,
        select: sourceChunkSelect,
    });
}

/**
 * Swaps a source's chunks for new ones, for example when it is processed again.
 * Both steps run in one transaction, so if saving fails the old chunks stay.
 */
export async function replaceSourceChunks(
    sourceId: string,
    chunks: Omit<CreateSourceChunkData, "sourceId">[],
) {
    const [, created] = await prisma.$transaction([
        deleteChunksBySourceId(sourceId),
        createSourceChunks(chunks.map((chunk) => ({ ...chunk, sourceId }))),
    ]);

    return created;
}

export function findChunksBySourceId(sourceId: string) {
    return prisma.sourceChunk.findMany({
        where: { sourceId },
        select: sourceChunkSelect,
        orderBy: { index: "asc" },
    });
}

/** Loads chunks by id, with the source they came from. Order is not kept. */
export function findChunksWithSource(workspaceId: string, chunkIds: string[]) {
    return prisma.sourceChunk.findMany({
        where: { id: { in: chunkIds }, source: { workspaceId } },
        select: {
            id: true,
            content: true,
            metadata: true,
            source: { select: { id: true, title: true, type: true } },
        },
    });
}
