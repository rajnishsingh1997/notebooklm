import { z } from "zod";
import { CHAT_MODELS } from "../lib/ai-config.js";
import { workspaceIdParamSchema } from "./workspace.validator.js";

export const conversationIdParamSchema = workspaceIdParamSchema.extend({
    conversationId: z.string().trim().min(1, "Conversation id is required"),
});

/**
 * Only the new question is accepted. Earlier messages are read from the
 * database, so a client cannot make up what the assistant said before.
 */
export const chatBodySchema = z.object({
    /** Leave out to start a new conversation. */
    conversationId: z.string().trim().min(1).optional(),
    message: z.string().trim().min(1, "Message is required").max(8000),
    model: z.enum(CHAT_MODELS).optional(),
});

export type ChatBody = z.infer<typeof chatBodySchema>;
