import { createAuthClient } from 'better-auth/react'

// The Express server that hosts the Better Auth routes (/api/auth/*).
export const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ?? 'http://localhost:8080'

export const authClient = createAuthClient({
  baseURL: SERVER_URL,
})

export const signInWithGoogle = () =>
  authClient.signIn.social({
    provider: 'google',
    // Where Google sign-in sends the user back to when it finishes.
    callbackURL: window.location.origin,
  })
