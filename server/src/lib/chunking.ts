/**
 * Splits source text into small, overlapping chunks for embedding and search.
 */

import { CHUNK_OVERLAP, CHUNK_SIZE } from "./ai-config.js";

/** Plain values only, so it can be saved in a JSON column. */
export type ChunkMetadata = Record<string, string | number | boolean>;

export type TextChunk = {
    /** Position in the source, starting at 0. */
    index: number;
    content: string;
    metadata?: ChunkMetadata;
};

type ChunkOptions = {
    /** Maximum characters per chunk, including the overlap. */
    chunkSize?: number;
    /** Up to this many characters are repeated from the previous chunk. */
    chunkOverlap?: number;
};

/** Tried in order: paragraphs, lines, sentences, then words. */
const SEPARATORS = ["\n\n", "\n", ". ", " "];

/**
 * Splits a text, such as a web page or transcript, into numbered chunks.
 *
 * @param options.metadata - Extra fields to attach to every chunk
 * @throws {RangeError} When the overlap is not smaller than the chunk size
 */
export function chunkText(
    text: string,
    options: ChunkOptions & { metadata?: ChunkMetadata } = {},
): TextChunk[] {
    return splitText(text, options).map((content, index) => ({
        index,
        content,
        metadata: options.metadata,
    }));
}

/**
 * Splits a document page by page, so every chunk has its page number in
 * `metadata.page`. `index` keeps counting across pages; empty pages are skipped.
 */
export function chunkPages(pages: string[], options: ChunkOptions = {}): TextChunk[] {
    return pages
        .flatMap((text, pageIndex) =>
            chunkText(text, { ...options, metadata: { page: pageIndex + 1 } }),
        )
        .map((chunk, index) => ({ ...chunk, index }));
}

function splitText(
    text: string,
    { chunkSize = CHUNK_SIZE, chunkOverlap = CHUNK_OVERLAP }: ChunkOptions,
): string[] {
    if (chunkOverlap < 0 || chunkOverlap >= chunkSize) {
        throw new RangeError("chunkOverlap must be at least 0 and less than chunkSize");
    }

    const trimmed = text.trim();
    if (trimmed.length <= chunkSize) {
        return trimmed ? [trimmed] : [];
    }

    // Leave room for the overlap, so a finished chunk never exceeds chunkSize.
    const bodySize = chunkSize - chunkOverlap;
    const bodies: string[] = [];
    let body = "";

    for (const piece of splitIntoPieces(trimmed, bodySize)) {
        if (body && body.length + piece.length > bodySize) {
            bodies.push(body);
            body = "";
        }
        body += piece;
    }
    bodies.push(body);

    return bodies
        .map((current, index) =>
            index === 0
                ? current.trim()
                : (getOverlap(bodies[index - 1], chunkOverlap) + current).trim(),
        )
        .filter(Boolean);
}

/**
 * Breaks text into pieces of at most `maxLength`, using smaller separators only
 * for the parts that are still too long. Joining the pieces gives the text back.
 */
function splitIntoPieces(
    text: string,
    maxLength: number,
    separators = SEPARATORS,
): string[] {
    if (text.length <= maxLength) {
        return [text];
    }

    const [separator, ...smallerSeparators] = separators;

    if (separator === undefined) {
        // One very long word, such as a URL: cut it by length.
        const pieces: string[] = [];
        for (let start = 0; start < text.length; start += maxLength) {
            pieces.push(text.slice(start, start + maxLength));
        }
        return pieces;
    }

    const parts = text.split(separator);
    return parts.flatMap((part, index) => {
        const isLast = index === parts.length - 1;
        const piece = isLast ? part : part + separator;
        return piece ? splitIntoPieces(piece, maxLength, smallerSeparators) : [];
    });
}

/** The end of the previous chunk, starting at a whole word where possible. */
function getOverlap(previous: string, length: number): string {
    if (length === 0) {
        return "";
    }
    if (previous.length <= length) {
        return previous;
    }

    const tail = previous.slice(-length);
    const firstSpace = tail.search(/\s\S/);
    return firstSpace === -1 ? tail : tail.slice(firstSpace + 1);
}
