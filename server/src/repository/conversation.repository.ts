import type { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/db.js";

export const conversationSelect = {
    id: true,
    workspaceId: true,
    title: true,
    createdAt: true,
    updatedAt: true,
} as const;

export type ConversationRecord = Prisma.ConversationGetPayload<{
    select: typeof conversationSelect;
}>;

export const messageSelect = {
    id: true,
    conversationId: true,
    role: true,
    content: true,
    citations: true,
    createdAt: true,
} as const;

export type MessageRecord = Prisma.MessageGetPayload<{
    select: typeof messageSelect;
}>;

export type SaveExchangeData = {
    conversationId: string;
    /** Set for a new conversation, which is created with its first messages. */
    newConversation?: { workspaceId: string; title: string };
    question: { content: string; createdAt: Date };
    answer: { id: string; content: string; citations: Prisma.InputJsonValue };
};

/** Lists a workspace's conversations, most recently used first. */
export function findConversationsByWorkspaceId(workspaceId: string) {
    return prisma.conversation.findMany({
        where: { workspaceId },
        select: conversationSelect,
        orderBy: { updatedAt: "desc" },
    });
}

export function findConversationByIdAndWorkspaceId(
    conversationId: string,
    workspaceId: string,
) {
    return prisma.conversation.findFirst({
        where: { id: conversationId, workspaceId },
        select: conversationSelect,
    });
}

/** Deletes a conversation; its messages go with it (`onDelete: Cascade`). */
export async function deleteConversationRecord(conversationId: string) {
    await prisma.conversation.delete({ where: { id: conversationId } });
}

export function findMessagesByConversationId(conversationId: string) {
    return prisma.message.findMany({
        where: { conversationId },
        select: messageSelect,
        orderBy: { createdAt: "asc" },
    });
}

/** Returns the last `limit` messages, oldest first. */
export async function findRecentMessages(conversationId: string, limit: number) {
    const messages = await prisma.message.findMany({
        where: { conversationId },
        select: { role: true, content: true },
        orderBy: { createdAt: "desc" },
        take: limit,
    });
    return messages.reverse();
}

/**
 * Saves a question with its answer in one transaction, so a conversation never
 * has one without the other. Also moves the conversation to the top of the list.
 *
 * @throws If an existing conversation was deleted in the meantime
 */
export async function saveExchange({
    conversationId,
    newConversation,
    question,
    answer,
}: SaveExchangeData) {
    const messages = {
        create: [
            // Both times are set here, because messages are sorted by them.
            { role: "USER" as const, ...question },
            { role: "ASSISTANT" as const, ...answer, createdAt: new Date() },
        ],
    };

    if (newConversation) {
        await prisma.conversation.create({
            data: { id: conversationId, ...newConversation, messages },
        });
        return;
    }

    await prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date(), messages },
    });
}
