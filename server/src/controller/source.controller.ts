
import type { Request, Response } from "express";
import {
    bulkDeleteSourcesSchema,
    createSourceSchema,
    importWebsiteSchema,
    importYoutubeSchema,
    listSourcesQuerySchema,
    reprocessSourcesSchema,
    sourceIdParamSchema,
    uploadPdfSchema,
    workspaceIdParamSchema,
} from "../validator/source.validator.js";
import {
    bulkDeleteSourcesForWorkspace,
    createTextOrMarkdownSource,
    deleteSourceForWorkspace,
    getSourceFileUrl,
    getSourceForWorkspace,
    importWebsiteSource,
    importYoutubeSource,
    listSourcesForWorkspace,
    reprocessSourcesForWorkspace,
    uploadPdfSource,
} from "../services/source.service.js";
import { getSessionUserId } from "../lib/session.js";
import { ValidationError } from "../types/app-error.js";


export const listSources = async (req: Request, res: Response) => {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    const filters = listSourcesQuerySchema.parse(req.query);

    const sources = await listSourcesForWorkspace(
        workspaceId,
        getSessionUserId(req),
        filters,
    );
    res.json(sources);
}

export async function createSource(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    const input = createSourceSchema.parse(req.body);
    const source = await createTextOrMarkdownSource(
        workspaceId,
        getSessionUserId(req),
        input,
    );
    res.status(201).json(source);
}

export async function getSource(req: Request, res: Response) {
    const { workspaceId, sourceId } = sourceIdParamSchema.parse(req.params);
    const source = await getSourceForWorkspace(
        workspaceId,
        sourceId,
        getSessionUserId(req),
    );
    res.json(source);
}

/**
 * Opens a source's stored file by redirecting to a fresh signed URL. Used as
 * a plain link (`<a href>`), so the browser sends the session cookie itself.
 */
export async function getSourceFile(req: Request, res: Response) {
    const { workspaceId, sourceId } = sourceIdParamSchema.parse(req.params);
    const url = await getSourceFileUrl(
        workspaceId,
        sourceId,
        getSessionUserId(req),
    );
    res.redirect(302, url);
}

export async function deleteSource(req: Request, res: Response) {
    const { workspaceId, sourceId } = sourceIdParamSchema.parse(req.params);
    await deleteSourceForWorkspace(
        workspaceId,
        sourceId,
        getSessionUserId(req),
    );
    res.status(204).send();
}

export async function bulkDeleteSources(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    const input = bulkDeleteSourcesSchema.parse(req.body);
    await bulkDeleteSourcesForWorkspace(
        workspaceId,
        getSessionUserId(req),
        input.sourceIds,
    );
    res.status(204).send();
}

export async function reprocessSources(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    // The body is optional: without one, every failed source is retried.
    const input = reprocessSourcesSchema.parse(req.body ?? {});
    const result = await reprocessSourcesForWorkspace(
        workspaceId,
        getSessionUserId(req),
        input,
    );
    res.json(result);
}

export async function importWebsite(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    const input = importWebsiteSchema.parse(req.body);
    const source = await importWebsiteSource(
        workspaceId,
        getSessionUserId(req),
        input,
    );
    res.status(201).json(source);
}

export async function importYoutube(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    const input = importYoutubeSchema.parse(req.body);
    const source = await importYoutubeSource(
        workspaceId,
        getSessionUserId(req),
        input,
    );
    res.status(201).json(source);
}

export async function uploadPdf(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);

    if (!req.file) {
        throw new ValidationError("PDF file is required");
    }

    const input = uploadPdfSchema.parse(req.body);
    const source = await uploadPdfSource(
        workspaceId,
        getSessionUserId(req),
        req.file,
        input,
    );
    res.status(201).json(source);
}
