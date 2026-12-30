import {
    deleteCloudinaryFiles,
    getSignedCloudinaryDownloadUrl,
    storedFileFromMetadata,
    uploadPdfToCloudinary,
    type StoredFile,
} from "../lib/cloudinary.js";
import { scrapeWebsite } from "../lib/firecrawl.js";
import { extractPdfFromBuffer } from "../lib/pdf.js";
import { fetchYoutubeTranscript } from "../lib/youtube.js";
import {
    createSourceRecord,
    deleteSourceRecord,
    deleteSourcesByIds,
    findSourceByIdAndWorkspaceId,
    findSourceIdsInWorkspace,
    findSourcesByWorkspaceId,
    type SourceListRecord,
    type SourceRecord,
} from "../repository/source.repository.js";
import { AppError, NotFoundError } from "../types/app-error.js";
import type {
    CreateSourceInput,
    ImportWebsiteInput,
    ImportYoutubeInput,
    ListSourcesQuery,
    UploadPdfInput,
} from "../validator/source.validator.js";
import { getWorkspaceByIdForUser } from "./workspace.service.js";

/**
 * Lists a workspace's sources, newest first, after verifying the user owns it.
 *
 * @param workspaceId - Workspace whose sources to list
 * @param userId - Authenticated user's id
 * @param filters - Optional title search (`q`), `type` and `status` filters
 * @returns The matching source records, without their content
 * @throws {NotFoundError} When the workspace is not found for this user
 */
export async function listSourcesForWorkspace(
    workspaceId: string,
    userId: string,
    filters: ListSourcesQuery = {},
): Promise<SourceListRecord[]> {
    await getWorkspaceByIdForUser(workspaceId, userId);
    return findSourcesByWorkspaceId(workspaceId, filters);
}

/**
 * Saves pasted text or markdown as a TEXT or MARKDOWN source.
 *
 * The source is saved as `PENDING`; chunking and indexing are not built yet.
 *
 * @param workspaceId - Workspace to attach the source to
 * @param userId - Authenticated user's id
 * @param input - Source type, title and content
 * @returns The new source record
 * @throws {NotFoundError} When the workspace is not found for this user
 */
export async function createTextOrMarkdownSource(
    workspaceId: string,
    userId: string,
    input: CreateSourceInput,
): Promise<SourceRecord> {
    await getWorkspaceByIdForUser(workspaceId, userId);

    return createSourceRecord({
        workspaceId,
        type: input.type,
        title: input.title,
        content: input.content,
        status: "PENDING",
    });
}

/**
 * Scrapes a website with Firecrawl and saves its markdown as a WEBSITE source.
 *
 * The source is saved as `PENDING`; chunking and indexing are not built yet.
 *
 * @param workspaceId - Workspace to attach the source to
 * @param userId - Authenticated user's id
 * @param input - URL and optional custom title
 * @returns The new source record
 * @throws {NotFoundError} When the workspace is not found for this user
 * @throws {ValidationError} When the URL cannot be scraped or has no content
 * @throws {AppError} When Firecrawl is not configured, rate limited, failing or too slow
 */
export async function importWebsiteSource(
    workspaceId: string,
    userId: string,
    input: ImportWebsiteInput,
): Promise<SourceRecord> {
    await getWorkspaceByIdForUser(workspaceId, userId);

    const scraped = await scrapeWebsite(input.url);

    return createSourceRecord({
        workspaceId,
        type: "WEBSITE",
        title: input.title || scraped.title || input.url,
        content: scraped.markdown,
        url: scraped.sourceUrl,
        status: "PENDING",
        metadata: {
            importedFrom: scraped.sourceUrl,
        },
    });
}

/**
 * Fetches a YouTube video's transcript and saves it as a YOUTUBE source.
 *
 * The source is saved as `PENDING`; chunking and indexing are not built yet.
 *
 * @param workspaceId - Workspace to attach the source to
 * @param userId - Authenticated user's id
 * @param input - Video URL and optional custom title
 * @returns The new source record
 * @throws {NotFoundError} When the workspace is not found for this user
 * @throws {ValidationError} When the URL is not a YouTube video, or the video
 *   is unavailable or has no captions
 * @throws {AppError} When YouTube blocks the request or fails
 */
export async function importYoutubeSource(
    workspaceId: string,
    userId: string,
    input: ImportYoutubeInput,
): Promise<SourceRecord> {
    await getWorkspaceByIdForUser(workspaceId, userId);

    const video = await fetchYoutubeTranscript(input.url);

    return createSourceRecord({
        workspaceId,
        type: "YOUTUBE",
        title: input.title || video.title || video.url,
        content: video.content,
        url: video.url,
        status: "PENDING",
        metadata: {
            videoId: video.videoId,
        },
    });
}

/**
 * Extracts a PDF's text, stores the file on Cloudinary and saves it as a PDF
 * source.
 *
 * Text is extracted before the upload, so a file that is not a readable PDF
 * (or has no text, like a scanned PDF) is rejected without being stored.
 * The source is saved as `PENDING`; chunking and indexing are not built yet.
 *
 * @param workspaceId - Workspace to attach the source to
 * @param userId - Authenticated user's id
 * @param file - PDF from the Multer upload, held in memory
 * @param input - Optional custom title (defaults to the filename without `.pdf`)
 * @returns The new source record
 * @throws {NotFoundError} When the workspace is not found for this user
 * @throws {ValidationError} When the file is not a readable PDF or has no text
 * @throws {AppError} When Cloudinary is not configured, rejects the upload or fails
 */
export async function uploadPdfSource(
    workspaceId: string,
    userId: string,
    file: Express.Multer.File,
    input: UploadPdfInput,
): Promise<SourceRecord> {
    await getWorkspaceByIdForUser(workspaceId, userId);

    const extracted = await extractPdfFromBuffer(file.buffer);
    const upload = await uploadPdfToCloudinary(file.buffer, file.originalname);

    try {
        return await createSourceRecord({
            workspaceId,
            type: "PDF",
            title: input.title || file.originalname.replace(/\.pdf$/i, ""),
            content: extracted.text,
            status: "PENDING",
            metadata: {
                fileUrl: upload.secureUrl,
                fileName: upload.originalFilename,
                fileSize: upload.bytes,
                publicId: upload.publicId,
                resourceType: upload.resourceType,
                pageCount: extracted.pageCount,
            },
        });
    } catch (error) {
        // No source points at the file now, so don't leave it on Cloudinary.
        await deleteCloudinaryFiles([upload]);
        throw error;
    }
}

/**
 * Loads a single source after verifying workspace ownership.
 *
 * @param workspaceId - Workspace the source belongs to
 * @param sourceId - Source to fetch
 * @param userId - Authenticated user's id
 * @returns Source record, including its content
 * @throws {NotFoundError} When the workspace or source is not found for this user
 */
export async function getSourceForWorkspace(
    workspaceId: string,
    sourceId: string,
    userId: string,
): Promise<SourceRecord> {
    await getWorkspaceByIdForUser(workspaceId, userId);

    const source = await findSourceByIdAndWorkspaceId(sourceId, workspaceId);

    if (!source) {
        throw new NotFoundError("Source not found");
    }

    return source;
}

/**
 * Creates a short-lived link to a source's stored file (a PDF) after
 * verifying ownership. The plain Cloudinary URL in `metadata.fileUrl` cannot
 * be used, because the account blocks public delivery of PDFs.
 *
 * @param workspaceId - Workspace the source belongs to
 * @param sourceId - Source whose file to open
 * @param userId - Authenticated user's id
 * @returns A signed URL that serves the file inline and expires after one hour
 * @throws {NotFoundError} When the source is not found for this user or has no stored file
 * @throws {AppError} 503 when Cloudinary is not configured
 */
export async function getSourceFileUrl(
    workspaceId: string,
    sourceId: string,
    userId: string,
): Promise<string> {
    const source = await getSourceForWorkspace(workspaceId, sourceId, userId);
    const file = storedFileFromMetadata(source.metadata);

    if (!file) {
        throw new NotFoundError("This source has no stored file");
    }

    const url = getSignedCloudinaryDownloadUrl(file.publicId, file.resourceType);

    if (!url) {
        console.error("Cloudinary credentials are not set");
        throw new AppError(503, "The file is unavailable right now");
    }

    return url;
}

/**
 * Deletes a source and its Postgres chunks after verifying ownership.
 *
 * @param workspaceId - Workspace the source belongs to
 * @param sourceId - Source to delete
 * @param userId - Authenticated user's id
 * @returns Resolves when the source row is deleted
 * @throws {NotFoundError} When the workspace or source is not found for this user
 */
export async function deleteSourceForWorkspace(
    workspaceId: string,
    sourceId: string,
    userId: string,
) {
    const source = await getSourceForWorkspace(workspaceId, sourceId, userId);
    // TODO: remove the source's vectors from the index once source processing exists.
    await deleteSourceRecord(sourceId);
    await deleteCloudinaryFiles(storedFilesOf([source]));
}

/**
 * Collects the Cloudinary files of the given sources, skipping sources that
 * have none (anything but a PDF).
 */
function storedFilesOf(sources: { metadata: unknown }[]): StoredFile[] {
    return sources.flatMap((source) => storedFileFromMetadata(source.metadata) ?? []);
}

/**
 * Deletes several sources all-or-nothing.
 *
 * Every id is checked first; if any is missing from this workspace, nothing is
 * deleted. The delete itself is a single statement, so it cannot stop halfway.
 *
 * @param workspaceId - Workspace containing the sources
 * @param userId - Authenticated user's id
 * @param sourceIds - Source ids to delete (duplicates are ignored)
 * @returns Resolves when all sources are deleted
 * @throws {NotFoundError} When the workspace, or any of the sources, is not found for this user
 */
export async function bulkDeleteSourcesForWorkspace(
    workspaceId: string,
    userId: string,
    sourceIds: string[],
) {
    await getWorkspaceByIdForUser(workspaceId, userId);

    const uniqueIds = [...new Set(sourceIds)];
    const found = await findSourceIdsInWorkspace(workspaceId, uniqueIds);

    if (found.length !== uniqueIds.length) {
        const foundIds = new Set(found.map((source) => source.id));
        const missing = uniqueIds.filter((id) => !foundIds.has(id));
        throw new NotFoundError(`Sources not found: ${missing.join(", ")}`);
    }

    // TODO: remove each source's vectors from the index once source processing
    // exists. Do it before deleting the rows, so a failure leaves them retryable.
    await deleteSourcesByIds(workspaceId, uniqueIds);
    await deleteCloudinaryFiles(storedFilesOf(found));
}
