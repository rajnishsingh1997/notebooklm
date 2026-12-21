import {
    createWorkspaceRecord,
    deleteWorkspaceRecord,
    findWorkspaceByIdAndUserId,
    findWorkspacesByUserId,
    updateWorkspaceRecord,
    type WorkspaceRecord,
} from "../repository/workspace.repository.js";

import { NotFoundError } from "../types/app-error.js";
import type {
    CreateWorkspaceInput,
    UpdateWorkspaceInput,
} from "../validator/workspace.validator.js";

/**
 * Lists the user's workspaces, most recently updated first.
 *
 * @param userId - Authenticated user's id
 * @returns The user's workspace records
 */
export function listWorkspacesForUser(
    userId: string,
): Promise<WorkspaceRecord[]> {
    return findWorkspacesByUserId(userId);
}

/**
 * Creates a workspace owned by the given user.
 *
 * @param userId - Authenticated user's id
 * @param input - Validated workspace fields
 * @returns The new workspace record
 */
export function createWorkspaceForUser(
    userId: string,
    input: CreateWorkspaceInput,
): Promise<WorkspaceRecord> {
    return createWorkspaceRecord(userId, input);
}

/**
 * Loads a workspace only if it belongs to the given user.
 *
 * @param workspaceId - Workspace to fetch
 * @param userId - Authenticated user's id
 * @returns The workspace record
 * @throws {NotFoundError} When the workspace does not exist or belongs to another user
 *
 *
 */
export async function getWorkspaceByIdForUser(
    workspaceId: string,
    userId: string,
): Promise<WorkspaceRecord> {
    const workspace = await findWorkspaceByIdAndUserId(workspaceId, userId);

    if (!workspace) {
        throw new NotFoundError("Workspace not found");
    }

    return workspace;
}

/**
 * Updates workspace settings after verifying the user owns it.
 *
 * @param workspaceId - Workspace to update
 * @param userId - Authenticated user's id
 * @param input - Partial workspace fields to change
 * @returns Updated workspace record
 * @throws {NotFoundError} When the workspace is not found for this user
 *
 */
export async function updateWorkspaceForUser(
    workspaceId: string,
    userId: string,
    input: UpdateWorkspaceInput,
) {
    await getWorkspaceByIdForUser(workspaceId, userId);
    return updateWorkspaceRecord(workspaceId, input);
}

/**
 * Deletes a workspace after verifying the user owns it.
 *
 * @param workspaceId - Workspace to delete
 * @param userId - Authenticated user's id
 * @returns Resolves when the workspace row is deleted
 * @throws {NotFoundError} When the workspace is not found for this user
 *
 */
export async function deleteWorkspaceForUser(
    workspaceId: string,
    userId: string,
) {
    await getWorkspaceByIdForUser(workspaceId, userId);
    await deleteWorkspaceRecord(workspaceId);
}