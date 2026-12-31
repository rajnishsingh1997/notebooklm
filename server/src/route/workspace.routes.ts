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
import { chatRoutes, conversationRoutes } from "./chat.routes.js";
import { sourceRoutes } from "./source.routes.js";

export const workspaceRoutes = Router();

workspaceRoutes.use(requireAuth);

// Nested after requireAuth so all of these routes are authenticated too.
workspaceRoutes.use("/:workspaceId/sources", sourceRoutes);
workspaceRoutes.use("/:workspaceId/chat", chatRoutes);
workspaceRoutes.use("/:workspaceId/conversations", conversationRoutes);

workspaceRoutes.get("/", asyncHandler(listWorkspaces));
workspaceRoutes.post("/", asyncHandler(createWorkspace));
workspaceRoutes.get("/:workspaceId", asyncHandler(getWorkspace));
workspaceRoutes.patch("/:workspaceId", asyncHandler(updateWorkspace));
workspaceRoutes.delete("/:workspaceId", asyncHandler(deleteWorkspace));