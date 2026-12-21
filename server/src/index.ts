import "dotenv/config";
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";

const app = express();
const PORT = process.env.PORT;

// credentials: true lets the browser send the login cookie from the client's origin.
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

// Better Auth reads the raw request body itself, so mount it before the body parsers.
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Server is healthy",
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
