import type { Request } from "express";
import { UnauthorizedError } from "../types/app-error.js";
import { auth } from "./auth.js";

export type Session = typeof auth.$Infer.Session;

declare global {
  namespace Express {
    interface Request {
      session?: Session;
    }
  }
}

export function getSessionUserId(req: Request): string {
  if (!req.session) {
    throw new UnauthorizedError();
  }
  return req.session.user.id;
}
