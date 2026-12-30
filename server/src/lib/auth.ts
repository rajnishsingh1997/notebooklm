import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./db.js";

const requireEnv = (name: string) => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`${name} is not set`);
    }
    return value;
};

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),
    // Where the auth routes live (this server), e.g. http://localhost:8080
    baseURL: requireEnv("BETTER_AUTH_URL"),
    // The frontend, which calls these routes from another origin
    trustedOrigins: [requireEnv("CLIENT_URL")],
    // A cancelled or failed Google sign-in returns to the frontend with
    // ?error=<code>, instead of Better Auth's own error page on this server
    onAPIError: {
        errorURL: requireEnv("CLIENT_URL"),
    },
    socialProviders: {
        google: {
            clientId: requireEnv("GOOGLE_CLIENT_ID"),
            clientSecret: requireEnv("GOOGLE_CLIENT_SECRET"),
        },
    },
});
