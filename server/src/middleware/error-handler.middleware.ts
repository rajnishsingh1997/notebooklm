import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { flattenError, ZodError } from "zod";
import { AppError } from "../types/app-error.js";
import { MAX_PDF_SIZE_BYTES } from "./upload.middleware.js";

export function errorHandler(
    error: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction,
): void {
    if (error instanceof AppError) {
        res.status(error.statusCode).json({
            error: error.message,
            details: error.details,
        });
        return;
    }

    if (error instanceof ZodError) {
        res.status(400).json({
            error: "Validation failed",
            details: flattenError(error).fieldErrors,
        });
        return;
    }

    if (error instanceof multer.MulterError) {
        const message =
            error.code === "LIMIT_FILE_SIZE"
                ? `File is too large. The limit is ${MAX_PDF_SIZE_BYTES / (1024 * 1024)} MB`
                : error.message;
        res.status(400).json({ error: message });
        return;
    }

    console.error(error);
    res.status(500).json({ error: "Internal server error" });
}