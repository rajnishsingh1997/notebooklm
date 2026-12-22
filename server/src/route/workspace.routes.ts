import { Router } from "express";
import {
    createWorkspace,
    deleteWorkspace,
    getWorkspace,
    listWorkspaces,
    updateWorkspace,
} from "../controller/workspace.controller.js";
import { requireAuth } from "../middleware/require-auth.middleware.js";
import { asyncHandler } from "../util/async-handler.js";
import { sourceRoutes } from "./source.routes.js";

export const workspaceRoutes = Router();

workspaceRoutes.use(requireAuth);

// Nested after requireAuth so every source route is authenticated too.
workspaceRoutes.use("/:workspaceId/sources", sourceRoutes);

workspaceRoutes.get("/", asyncHandler(listWorkspaces));
workspaceRoutes.post("/", asyncHandler(createWorkspace));
workspaceRoutes.get("/:workspaceId", asyncHandler(getWorkspace));
workspaceRoutes.patch("/:workspaceId", asyncHandler(updateWorkspace));
workspaceRoutes.delete("/:workspaceId", asyncHandler(deleteWorkspace));