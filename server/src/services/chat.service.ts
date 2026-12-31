/**
 * Chat with a workspace's sources.
 *
 * ```
 * question
 *   → retrieveChunks    — closest source chunks (Qdrant + Postgres)
 *   → streamText        — stream the answer to the browser
 *   → saveExchange      — save question, answer and citations together
 * ```
 */

import { randomUUID } from "node:crypto";
import { openai } from "@ai-sdk/openai";
import {
    pipeUIMessageStreamToResponse,
    streamText,
    toUIMessageStream,
} from "ai";
import type { Response } from "express";
import {
    CHAT_MODEL,
    CHAT_MODELS,
    RECENT_MESSAGE_WINDOW,
} from "../lib/ai-config.js";
import { buildChatPrompt, retrieveChunks } from "../lib/retrieval.js";
import {
    deleteConversationRecord,
    findConversationByIdAndWorkspaceId,
    findConversationsByWorkspaceId,
    findMessagesByConversationId,
    findRecentMessages,
    saveExchange,
    type ConversationRecord,
    type MessageRecord,
} from "../repository/conversation.repository.js";
import { NotFoundError } from "../types/app-error.js";
import type { ChatBody } from "../validator/chat.validator.js";
import { getWorkspaceByIdForUser } from "./workspace.service.js";

const TITLE_MAX_LENGTH = 72;
const EXCERPT_MAX_LENGTH = 280;

/**
 * Lists a workspace's conversations, most recently used first.
 *
 * @throws {NotFoundError} When the workspace is not found for this user
 */
export async function listConversationsForWorkspace(
    workspaceId: string,
    userId: string,
): Promise<ConversationRecord[]> {
    await getWorkspaceByIdForUser(workspaceId, userId);
    return findConversationsByWorkspaceId(workspaceId);
}

/**
 * Loads every message of a conversation, oldest first.
 *
 * @throws {NotFoundError} When the workspace or conversation is not found for this user
 */
export async function getConversationMessages(
    workspaceId: string,
    conversationId: string,
    userId: string,
): Promise<MessageRecord[]> {
    await getWorkspaceByIdForUser(workspaceId, userId);
    await requireConversation(workspaceId, conversationId);
    return findMessagesByConversationId(conversationId);
}

/**
 * Deletes a conversation and its messages.
 *
 * @throws {NotFoundError} When the workspace or conversation is not found for this user
 */
export async function deleteConversationForWorkspace(
    workspaceId: string,
    conversationId: string,
    userId: string,
): Promise<void> {
    await getWorkspaceByIdForUser(workspaceId, userId);
    await requireConversation(workspaceId, conversationId);
    await deleteConversationRecord(conversationId);
}

/**
 * Answers a question from the workspace's sources and streams the reply.
 *
 * The conversation id and citations are sent as message metadata when the
 * stream starts. Nothing is saved until the answer is complete, so a failed
 * answer leaves no unanswered question behind. An answer is still finished and
 * saved if the browser disconnects.
 *
 * @param res - Response to stream to
 * @param input - Question, with optional conversation and model
 * @throws {NotFoundError} When the workspace or conversation is not found for this user
 * @throws {AppError} When OpenAI or Qdrant is not configured or fails before the stream starts
 */
export async function streamChatAnswer(
    res: Response,
    workspaceId: string,
    userId: string,
    input: ChatBody,
): Promise<void> {
    const askedAt = new Date();
    const workspace = await getWorkspaceByIdForUser(workspaceId, userId);

    if (input.conversationId) {
        await requireConversation(workspaceId, input.conversationId);
    }

    const [history, chunks] = await Promise.all([
        input.conversationId
            ? findRecentMessages(input.conversationId, RECENT_MESSAGE_WINDOW)
            : [],
        retrieveChunks(workspaceId, input.message),
    ]);

    const requestedModel = input.model ?? workspace.defaultModel;
    const model = CHAT_MODELS.find((name) => name === requestedModel) ?? CHAT_MODEL;
    const conversationId = input.conversationId ?? randomUUID();
    const answerId = randomUUID();
    const citations = chunks.map(({ text, ...chunk }) => ({
        ...chunk,
        excerpt: text.slice(0, EXCERPT_MAX_LENGTH),
    }));

    const result = streamText({
        model: openai(model),
        instructions: buildChatPrompt(chunks),
        messages: [
            ...history.map(({ role, content }) => ({
                role: role === "USER" ? ("user" as const) : ("assistant" as const),
                content,
            })),
            { role: "user" as const, content: input.message },
        ],
        onError: ({ error }) => {
            console.error("Chat answer failed:", error);
        },
        onEnd: async ({ text, finishReason }) => {
            if (finishReason === "error" || !text.trim()) {
                return;
            }

            try {
                await saveExchange({
                    conversationId,
                    newConversation: input.conversationId
                        ? undefined
                        : { workspaceId, title: buildTitle(input.message) },
                    question: { content: input.message, createdAt: askedAt },
                    answer: { id: answerId, content: text, citations },
                });
            } catch (error) {
                console.error(`Could not save conversation ${conversationId}:`, error);
            }
        },
    });

    // Keeps the answer going, and so saved, if the browser disconnects.
    void result.consumeStream();

    await pipeUIMessageStreamToResponse({
        response: res,
        stream: toUIMessageStream({
            stream: result.stream,
            generateMessageId: () => answerId,
            messageMetadata: ({ part }) =>
                part.type === "start" ? { conversationId, citations } : undefined,
            onError: () => "Could not finish the answer. Try again in a moment",
        }),
    });
}

async function requireConversation(workspaceId: string, conversationId: string) {
    const conversation = await findConversationByIdAndWorkspaceId(
        conversationId,
        workspaceId,
    );
    if (!conversation) {
        throw new NotFoundError("Conversation not found");
    }
}

/** Uses the first question, shortened, as the conversation's title. */
function buildTitle(question: string): string {
    const title = question.replace(/\s+/g, " ").trim();
    return title.length > TITLE_MAX_LENGTH
        ? `${title.slice(0, TITLE_MAX_LENGTH).trim()}…`
        : title;
}
