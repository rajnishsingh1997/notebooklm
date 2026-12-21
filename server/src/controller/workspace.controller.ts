import type { Request, Response } from "express";
import { getSessionUserId } from "../lib/session.js";
import {
    createWorkspaceForUser,
    deleteWorkspaceForUser,
    getWorkspaceByIdForUser,
    listWorkspacesForUser,
    updateWorkspaceForUser,
} from "../services/workspace.service.js";
import {
    createWorkspaceSchema,
    updateWorkspaceSchema,
    workspaceIdParamSchema,
} from "../validator/workspace.validator.js";

export async function listWorkspaces(req: Request, res: Response) {
    const workspaces = await listWorkspacesForUser(getSessionUserId(req));
    res.json(workspaces);
}

export async function getWorkspace(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    const workspace = await getWorkspaceByIdForUser(
        workspaceId,
        getSessionUserId(req),
    );
    res.json(workspace);
}

export async function createWorkspace(req: Request, res: Response) {
    const input = createWorkspaceSchema.parse(req.body);
    const workspace = await createWorkspaceForUser(
        getSessionUserId(req),
        input,
    );
    res.status(201).json(workspace);
}

export async function updateWorkspace(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    const input = updateWorkspaceSchema.parse(req.body);
    const workspace = await updateWorkspaceForUser(
        workspaceId,
        getSessionUserId(req),
        input,
    );
    res.json(workspace);
}

export async function deleteWorkspace(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    await deleteWorkspaceForUser(workspaceId, getSessionUserId(req));
    res.status(204).send();
}