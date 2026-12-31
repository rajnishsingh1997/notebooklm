import { prisma } from "../lib/db.js";
import type {
    Prisma,
    SourceStatus,
    SourceType,
} from "../generated/prisma/client.js";
import type { ListSourcesQuery } from "../validator/source.validator.js";

/** Full source fields, used when loading a single source. */
export const sourceSelect = {
    id: true,
    workspaceId: true,
    type: true,
    title: true,
    content: true,
    url: true,
    status: true,
    metadata: true,
    createdAt: true,
    updatedAt: true,
} as const;

export type SourceRecord = Prisma.SourceGetPayload<{
    select: typeof sourceSelect;
}>;

export type CreateSourceData = {
    workspaceId: string;
    type: SourceRecord["type"];
    title: string;
    content?: string | null;
    url?: string | null;
    status?: SourceRecord["status"];
    metadata?: Prisma.InputJsonValue;
};

export type UpdateSourceData = {
    status?: SourceRecord["status"];
    content?: string;
    /** Replaces the whole column, so include the existing fields to keep them. */
    metadata?: Prisma.InputJsonValue;
};

/**
 * Fields returned when listing sources. `content` is left out on purpose:
 * it can be very large and the list view does not need it.
 */
export const sourceListSelect = {
    id: true,
    workspaceId: true,
    type: true,
    title: true,
    url: true,
    status: true,
    createdAt: true,
    updatedAt: true,
} as const;

export type SourceListRecord = {
    id: string;
    workspaceId: string;
    type: SourceType;
    title: string;
    url: string | null;
    status: SourceStatus;
    createdAt: Date;
    updatedAt: Date;
};

export function findSourcesByWorkspaceId(
    workspaceId: string,
    filters: ListSourcesQuery,
) {
    return prisma.source.findMany({
        where: {
            workspaceId,
            ...(filters.type && { type: filters.type }),
            ...(filters.status && { status: filters.status }),
            ...(filters.q && {
                title: { contains: filters.q, mode: "insensitive" as const },
            }),
        },
        select: sourceListSelect,
        orderBy: { createdAt: "desc" },
    });
}

export function findSourceByIdAndWorkspaceId(
    sourceId: string,
    workspaceId: string,
) {
    return prisma.source.findFirst({
        where: { id: sourceId, workspaceId },
        select: sourceSelect,
    });
}

/**
 * Finds a source in any workspace, for background processing. It does not check
 * who owns the source, so use `findSourceByIdAndWorkspaceId` for user requests.
 */
export function findSourceById(sourceId: string) {
    return prisma.source.findUnique({
        where: { id: sourceId },
        select: sourceSelect,
    });
}

/**
 * Returns the sources from `sourceIds` that exist in this workspace, with
 * their `metadata` so any stored files can be cleaned up after a delete.
 */
export function findSourceIdsInWorkspace(
    workspaceId: string,
    sourceIds: string[],
) {
    return prisma.source.findMany({
        where: { workspaceId, id: { in: sourceIds } },
        select: { id: true, metadata: true },
    });
}

/** Returns the `metadata` of every PDF source in a workspace. */
export function findPdfSourceMetadataInWorkspace(workspaceId: string) {
    return prisma.source.findMany({
        where: { workspaceId, type: "PDF" },
        select: { metadata: true },
    });
}

export function createSourceRecord(data: CreateSourceData) {
    return prisma.source.create({
        data: {
            workspaceId: data.workspaceId,
            type: data.type,
            title: data.title,
            content: data.content ?? null,
            url: data.url ?? null,
            status: data.status ?? "PENDING",
            metadata: data.metadata,
        },
        select: sourceSelect,
    });
}

/** Returns a workspace's `FAILED` sources, or only those in `sourceIds` if given. */
export function findFailedSources(workspaceId: string, sourceIds?: string[]) {
    return prisma.source.findMany({
        where: {
            workspaceId,
            status: "FAILED",
            ...(sourceIds && { id: { in: sourceIds } }),
        },
        select: { id: true, workspaceId: true, metadata: true },
    });
}

/**
 * Sets a source back to `PENDING`, but only if it is still `FAILED`, so two
 * requests at the same time cannot both restart it.
 *
 * @returns Whether this call was the one that reset it
 */
export async function resetFailedSource(
    sourceId: string,
    metadata: Prisma.InputJsonValue,
): Promise<boolean> {
    const { count } = await prisma.source.updateMany({
        where: { id: sourceId, status: "FAILED" },
        data: { status: "PENDING", metadata },
    });
    return count > 0;
}

/** Updates only the given fields and returns the updated source. */
export function updateSourceRecord(sourceId: string, data: UpdateSourceData) {
    return prisma.source.update({
        where: { id: sourceId },
        data,
        select: sourceSelect,
    });
}

/**
 * Deletes several sources in one statement, so either all rows go or none do.
 * Their `SourceChunk` rows go with them (`onDelete: Cascade`).
 */
export function deleteSourcesByIds(workspaceId: string, sourceIds: string[]) {
    return prisma.source.deleteMany({
        where: { workspaceId, id: { in: sourceIds } },
    });
}

/** Deletes a source row; its `SourceChunk` rows go with it (`onDelete: Cascade`). */
export async function deleteSourceRecord(sourceId: string) {
    await prisma.source.delete({
        where: { id: sourceId },
    });
}
