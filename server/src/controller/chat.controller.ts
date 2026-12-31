import type { Request, Response } from "express";
import { getSessionUserId } from "../lib/session.js";
import {
    deleteConversationForWorkspace,
    getConversationMessages,
    listConversationsForWorkspace,
    streamChatAnswer,
} from "../services/chat.service.js";
import {
    chatBodySchema,
    conversationIdParamSchema,
} from "../validator/chat.validator.js";
import { workspaceIdParamSchema } from "../validator/workspace.validator.js";

export async function streamChat(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    const input = chatBodySchema.parse(req.body);
    await streamChatAnswer(res, workspaceId, getSessionUserId(req), input);
}

export async function listConversations(req: Request, res: Response) {
    const { workspaceId } = workspaceIdParamSchema.parse(req.params);
    const conversations = await listConversationsForWorkspace(
        workspaceId,
        getSessionUserId(req),
    );
    res.json(conversations);
}

export async function listMessages(req: Request, res: Response) {
    const { workspaceId, conversationId } = conversationIdParamSchema.parse(
        req.params,
    );
    const messages = await getConversationMessages(
        workspaceId,
        conversationId,
        getSessionUserId(req),
    );
    res.json(messages);
}

export async function deleteConversation(req: Request, res: Response) {
    const { workspaceId, conversationId } = conversationIdParamSchema.parse(
        req.params,
    );
    await deleteConversationForWorkspace(
        workspaceId,
        conversationId,
        getSessionUserId(req),
    );
    res.status(204).send();
}
