import "dotenv/config";
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";
import { ensureSourceChunksCollection } from "./lib/qdrant.js";
import { errorHandler } from "./middleware/error-handler.middleware.js";
import { workspaceRoutes } from "./route/workspace.routes.js";

const app = express();
const PORT = process.env.PORT;

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

// Better Auth reads the raw request body itself, so mount it before the body parsers.
app.all("/api/auth/*splat", toNodeHandler(auth));

// Pasted text and markdown sources arrive as JSON; the default limit is 100kb.
app.use(bodyParser.json({ limit: "5mb" }));
app.use(bodyParser.urlencoded({ extended: true }));

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Server is healthy",
  });
});

app.use("/api/workspaces", workspaceRoutes);

// Must come after all routes so it receives their errors.
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// Search is optional for the rest of the app, so keep running if Qdrant is down.
ensureSourceChunksCollection().catch((error: unknown) => {
  console.error("Could not prepare the Qdrant collection:", error);
});
