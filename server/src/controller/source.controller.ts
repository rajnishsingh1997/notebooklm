
import type { Request, Response } from "express";
import {
    bulkDeleteSourcesSchema,
    createSourceSchema,
    importWebsiteSchema,
    listSourcesQuerySchema,
    sourceIdParamSchema,
    workspaceIdParamSchema,
} from "../validator/source.validator.js";
import {
    bulkDeleteSourcesForWorkspace,
    createTextOrMarkdownSource,
    deleteSourceForWorkspace,
    getSourceForWorkspace,
    importWebsiteSource,
    listSourcesForWorkspace,
} from "../services/source.service.js";
import { getSessionUserId } from "../lib/session.js";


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
