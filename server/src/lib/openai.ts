/**
 * OpenAI integration for turning text into embeddings (vectors for search).
 *
 * Requires `OPENAI_API_KEY` in the environment.
 */

import OpenAI from "openai";
import { AppError } from "../types/app-error.js";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from "./ai-config.js";

const AI_UNAVAILABLE = "AI features are unavailable right now";

/** OpenAI limits the inputs and total tokens per request, so send in batches. */
const EMBEDDING_BATCH_SIZE = 200;

let client: OpenAI | null = null;

function getClient(): OpenAI {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
        console.error("OPENAI_API_KEY is not set");
        throw new AppError(503, AI_UNAVAILABLE);
    }

    client ??= new OpenAI({ apiKey });
    return client;
}

/**
 * Creates one embedding for each text, in the same order.
 *
 * @param texts - Non-empty strings, such as chunks from `chunkText()`
 * @returns Vectors with `EMBEDDING_DIMENSIONS` numbers each
 * @throws {AppError} 503 when OpenAI is not configured
 * @throws {AppError} 429 or 502 when OpenAI is rate limited or failing
 */
export async function embedTexts(texts: string[]): Promise<number[][]> {
    const embeddings: number[][] = [];

    for (let start = 0; start < texts.length; start += EMBEDDING_BATCH_SIZE) {
        const response = await getClient()
            .embeddings.create({
                model: EMBEDDING_MODEL,
                input: texts.slice(start, start + EMBEDDING_BATCH_SIZE),
                dimensions: EMBEDDING_DIMENSIONS,
            })
            .catch((error: unknown) => {
                throw toAppError(error);
            });

        const inOrder = response.data.sort((a, b) => a.index - b.index);
        embeddings.push(...inOrder.map((item) => item.embedding));
    }

    return embeddings;
}

function toAppError(error: unknown): AppError {
    console.error("OpenAI request failed:", error);

    // OpenAI also answers 429 when the account has run out of credits.
    if (error instanceof OpenAI.RateLimitError && error.code !== "insufficient_quota") {
        return new AppError(429, "Too many AI requests. Try again in a moment");
    }

    return new AppError(502, AI_UNAVAILABLE);
}
