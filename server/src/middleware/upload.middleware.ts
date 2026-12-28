import multer from "multer";
import { ValidationError } from "../types/app-error.js";

export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024;

/**
 * Multer instance for PDF uploads. Files are kept in memory (`file.buffer`)
 * so they can be parsed and sent to Cloudinary without touching the disk.
 *
 * The mimetype check only trusts what the browser reports; the real check
 * is parsing the file with unpdf, which rejects anything that is not a PDF.
 */
export const pdfUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_PDF_SIZE_BYTES, files: 1 },
    fileFilter: (_req, file, callback) => {
        if (file.mimetype === "application/pdf") {
            callback(null, true);
            return;
        }

        callback(new ValidationError("Only PDF files are allowed"));
    },
});

/** Accepts one PDF in the `file` field of a multipart form. */
export const uploadSinglePdf = pdfUpload.single("file");
