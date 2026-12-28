/**
 * PDF text extraction utilities using `unpdf`.
 *
 * Works on in-memory buffers (at upload time) and on PDFs stored on Cloudinary.
 */

import { extractText, getDocumentProxy } from "unpdf";
import { AppError, ValidationError } from "../types/app-error.js";
import { getSignedCloudinaryDownloadUrl } from "./cloudinary.js";

/** Result of extracting text from a PDF document. */
export type PdfExtractResult = {
    text: string;
    pages: string[];
    pageCount: number;
};

/**
 * Extracts plain text from a PDF buffer (upload-time or downloaded file).
 *
 * The bytes are copied before parsing, because PDF.js takes ownership of the
 * buffer it is given and the caller may still need theirs (for example to
 * upload the same file to Cloudinary).
 *
 * @param buffer - PDF bytes as Buffer or ArrayBuffer
 * @returns Joined full text, per-page strings, and total page count
 * @throws {ValidationError} When the file is not a readable PDF or has no text
 *   (for example a scanned PDF made only of images)
 */
export async function extractPdfFromBuffer(
    buffer: ArrayBuffer | Buffer,
): Promise<PdfExtractResult> {
    const bytes =
        buffer instanceof Buffer
            ? new Uint8Array(buffer)
            : new Uint8Array(buffer.slice(0));

    let pdf: Awaited<ReturnType<typeof getDocumentProxy>>;
    try {
        pdf = await getDocumentProxy(bytes);
    } catch {
        throw new ValidationError("This file is not a readable PDF");
    }

    try {
        const { totalPages, text } = await extractText(pdf, {
            mergePages: false,
        });

        const pages = text.map((page) => page.trim());
        const joined = pages.filter(Boolean).join("\n\n");

        if (!joined) {
            throw new ValidationError(
                "No text could be extracted from this PDF. Scanned PDFs are not supported yet",
            );
        }

        return {
            text: joined,
            pages,
            pageCount: totalPages,
        };
    } finally {
        // Frees the parsed document; PDF.js keeps it in memory otherwise.
        await pdf.loadingTask.destroy();
    }
}

async function downloadPdf(url: string): Promise<ArrayBuffer> {
    const response = await fetch(url);

    if (!response.ok) {
        console.error(`Failed to download PDF from Cloudinary (${response.status})`);
        throw new AppError(502, "Could not load the stored PDF");
    }

    return response.arrayBuffer();
}

/**
 * Extracts text from a PDF stored on Cloudinary.
 *
 * Downloads through a signed URL when `publicId` is known, because this
 * Cloudinary account blocks public delivery of PDFs and the plain `fileUrl`
 * returns 401. Falls back to `fileUrl` when Cloudinary credentials are not
 * set or the source has no `publicId`.
 *
 * @param input - Cloudinary file URL, public id, and resource type
 * @returns Extracted text and per-page content
 * @throws {AppError} 502 when the file cannot be downloaded
 * @throws {ValidationError} When the file is not a readable PDF or has no text
 */
export async function extractPdfFromCloudinary(input: {
    fileUrl: string;
    publicId?: string;
    resourceType?: "raw" | "image";
}): Promise<PdfExtractResult> {
    const signedUrl = input.publicId
        ? getSignedCloudinaryDownloadUrl(
              input.publicId,
              input.resourceType ?? "raw",
          )
        : null;

    const buffer = await downloadPdf(signedUrl ?? input.fileUrl);
    return extractPdfFromBuffer(buffer);
}
