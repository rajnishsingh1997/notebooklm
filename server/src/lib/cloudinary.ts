
import {
    v2 as cloudinary,
    type UploadApiErrorResponse,
    type UploadApiResponse,
} from "cloudinary";
import { AppError, ValidationError } from "../types/app-error.js";

const PDF_FOLDER = "notebooklm/pdfs";
const UPLOAD_UNAVAILABLE = "File upload is unavailable right now";

/** Normalized result returned after a successful Cloudinary upload. */
export type CloudinaryUploadResult = {
    secureUrl: string;
    publicId: string;
    bytes: number;
    originalFilename: string;
    resourceType: "raw" | "image";
};

/**
 * Applies the Cloudinary credentials from the environment.
 *
 * @returns `true` when all three credentials are set, otherwise `false`
 */
function configureCloudinary(): boolean {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
        return false;
    }

    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
    });

    return true;
}

/**
 * Builds a signed download URL for a stored file. It goes through the
 * Cloudinary API rather than the CDN, so it works even though the account
 * blocks public delivery of PDFs and the plain `secureUrl` returns 401.
 * The URL expires after one hour.
 *
 * @param publicId - Cloudinary public id of the file
 * @param resourceType - Resource type the file was stored as
 * @returns The signed URL, or `null` when Cloudinary is not configured
 */
export function getSignedCloudinaryDownloadUrl(
    publicId: string,
    resourceType: "raw" | "image" = "raw",
) {
    if (!configureCloudinary()) {
        return null;
    }

    // Raw public ids already end in ".pdf", so no separate format is passed.
    return cloudinary.utils.private_download_url(publicId, "", {
        resource_type: resourceType,
        type: "upload",
    });
}

/**
 * Uploads a PDF buffer to Cloudinary as a signed `raw` upload.
 *
 * @param buffer - PDF file bytes from Multer
 * @param filename - Original filename, used as the start of the public id
 * @returns Upload metadata including secure URL and public id
 * @throws {AppError} 503 when Cloudinary is not configured or rejects our credentials
 * @throws {ValidationError} When Cloudinary rejects the file itself
 * @throws {AppError} 502 when Cloudinary fails or cannot be reached
 */
export async function uploadPdfToCloudinary(
    buffer: Buffer,
    filename: string,
): Promise<CloudinaryUploadResult> {
    if (!configureCloudinary()) {
        console.error("Cloudinary credentials are not set");
        throw new AppError(503, UPLOAD_UNAVAILABLE);
    }

    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                resource_type: "raw",
                folder: PDF_FOLDER,
                // Keeps a readable name and the .pdf extension in the public id,
                // with a random suffix so two files with the same name don't clash.
                filename_override: filename,
                use_filename: true,
                unique_filename: true,
            },
            (error, response) => {
                if (error || !response) {
                    reject(toAppError(error));
                    return;
                }
                resolve(response);
            },
        );

        stream.end(buffer);
    });

    return {
        secureUrl: result.secure_url,
        publicId: result.public_id,
        bytes: result.bytes,
        originalFilename: filename,
        resourceType: result.resource_type === "image" ? "image" : "raw",
    };
}

/** Where a source's file lives on Cloudinary. */
export type StoredFile = {
    publicId: string;
    resourceType: "raw" | "image";
};

/**
 * Reads the Cloudinary file reference from a source's `metadata`.
 *
 * @param metadata - The source's `metadata` JSON
 * @returns The stored file, or `null` when the source has no Cloudinary file
 */
export function storedFileFromMetadata(metadata: unknown): StoredFile | null {
    if (!metadata || typeof metadata !== "object") {
        return null;
    }

    const { publicId, resourceType } = metadata as Record<string, unknown>;

    if (typeof publicId !== "string" || !publicId) {
        return null;
    }

    return {
        publicId,
        resourceType: resourceType === "image" ? "image" : "raw",
    };
}

/**
 * Deletes files from Cloudinary, best effort: a failure is logged but never
 * thrown, so it cannot fail the request that triggered the cleanup.
 *
 * @param files - Files to delete
 * @returns Resolves once every delete has finished or failed
 */
export async function deleteCloudinaryFiles(files: StoredFile[]): Promise<void> {
    if (files.length === 0) {
        return;
    }

    if (!configureCloudinary()) {
        console.error(
            `Cloudinary credentials are not set; could not delete ${files.length} file(s):`,
            files.map((file) => file.publicId),
        );
        return;
    }

    const results = await Promise.allSettled(
        files.map((file) =>
            cloudinary.uploader.destroy(file.publicId, {
                resource_type: file.resourceType,
                invalidate: true,
            }),
        ),
    );

    results.forEach((result, index) => {
        const { publicId } = files[index]!;

        if (result.status === "rejected") {
            console.error(`Could not delete Cloudinary file ${publicId}:`, result.reason);
        } else if (result.value?.result !== "ok" && result.value?.result !== "not found") {
            console.error(`Could not delete Cloudinary file ${publicId}:`, result.value);
        }
    });
}

/**
 * Turns a Cloudinary upload failure into an `AppError`. Problems with our
 * credentials or Cloudinary itself are logged in full but shown to the user
 * only as a generic message.
 */
function toAppError(error: UploadApiErrorResponse | undefined): AppError {
    const status = error?.http_code;

    if (status === 401 || status === 403) {
        console.error(`Cloudinary rejected the upload (${status}):`, error?.message);
        return new AppError(503, UPLOAD_UNAVAILABLE);
    }

    if (status === 400) {
        return new ValidationError(
            error?.message ?? "Cloudinary could not store this file",
        );
    }

    console.error(
        `Cloudinary upload failed (${status ?? "no status"}):`,
        error?.message ?? error,
    );
    return new AppError(502, UPLOAD_UNAVAILABLE);
}
