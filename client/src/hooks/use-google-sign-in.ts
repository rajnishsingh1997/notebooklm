import { useState } from 'react'
import { toast } from '@/components/ui/toast'
import { signInWithGoogle } from '@/lib/auth-client'

/**
 * Starts Google sign-in and shows a toast if it can't start, for example when
 * the server is down. On success the browser leaves for Google.
 */
export function useGoogleSignIn() {
  const [isStarting, setIsStarting] = useState(false)

  async function signIn() {
    setIsStarting(true)
    // A network failure can throw instead of returning an error.
    const failed = await signInWithGoogle().then(
      ({ error }) => Boolean(error),
      () => true,
    )
    setIsStarting(false)

    if (failed) {
      toast.add({
        type: 'error',
        title: 'Could not start Google sign-in',
        description: 'Please try again in a moment.',
      })
    }
  }

  return { signIn: () => void signIn(), isStarting }
}
