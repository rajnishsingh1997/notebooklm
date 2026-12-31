import { Router } from "express";
import {
    deleteConversation,
    listConversations,
    listMessages,
    streamChat,
} from "../controller/chat.controller.js";
import { asyncHandler } from "../util/async-handler.js";

export const chatRoutes = Router({ mergeParams: true });

chatRoutes.post("/", asyncHandler(streamChat));

export const conversationRoutes = Router({ mergeParams: true });

conversationRoutes.get("/", asyncHandler(listConversations));
conversationRoutes.get("/:conversationId/messages", asyncHandler(listMessages));
conversationRoutes.delete("/:conversationId", asyncHandler(deleteConversation));
