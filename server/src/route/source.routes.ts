import { Router } from "express";
import { asyncHandler } from "../util/async-handler.js";
import {
    bulkDeleteSources,
    createSource,
    deleteSource,
    getSource,
    getSourceFile,
    importWebsite,
    importYoutube,
    listSources,
    reprocessSources,
    uploadPdf,
} from "../controller/source.controller.js";
import { uploadSinglePdf } from "../middleware/upload.middleware.js";

export const sourceRoutes = Router({ mergeParams: true });

sourceRoutes.get("/", asyncHandler(listSources));
sourceRoutes.post("/", asyncHandler(createSource));
sourceRoutes.post("/bulk-delete", asyncHandler(bulkDeleteSources));
sourceRoutes.post("/reprocess", asyncHandler(reprocessSources));
sourceRoutes.post("/import/website", asyncHandler(importWebsite));
sourceRoutes.post("/import/youtube", asyncHandler(importYoutube));
sourceRoutes.post("/upload", uploadSinglePdf, asyncHandler(uploadPdf));
sourceRoutes.get("/:sourceId", asyncHandler(getSource));
sourceRoutes.get("/:sourceId/file", asyncHandler(getSourceFile));
sourceRoutes.delete("/:sourceId", asyncHandler(deleteSource));