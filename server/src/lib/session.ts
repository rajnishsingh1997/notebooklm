import { auth } from "./auth.js";

export type Session = typeof auth.$Infer.Session;

declare global {
  namespace Express {
    interface Request {
      session?: Session;
    }
  }
}
