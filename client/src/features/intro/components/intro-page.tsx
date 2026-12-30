import { LogInIcon } from 'lucide-react'
import { Navigate, useSearchParams } from 'react-router'
import { Footer } from '@/components/footer'
import { Header } from '@/components/header'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { SourceTypeIcon } from '@/features/sources/components/source-type-icon'
import { useGoogleSignIn } from '@/hooks/use-google-sign-in'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'
import { ImportAnimation } from './import-animation'
import { StudentScene } from './student-scene'
import '../intro.css'

const SOURCES = [
  {
    type: 'WEBSITE',
    color: 'var(--intro-website)',
    title: 'Web pages',
    description:
      'Paste a link. The page is saved as clean text you can read in the app.',
  },
  {
    type: 'YOUTUBE',
    color: 'var(--intro-youtube)',
    title: 'YouTube videos',
    description:
      'Paste a link. If the video has captions, you get them as a transcript.',
  },
  {
    type: 'PDF',
    color: 'var(--intro-pdf)',
    title: 'PDF files',
    description:
      'Upload a file up to 10 MB. Its text is extracted and the original is kept.',
  },
] as const

// One column for the header, page content and footer.
const COLUMN = 'mx-auto w-full max-w-[81.5rem] px-4 sm:px-8'

/** The signed-out landing page. Signed-in visitors go to their notebooks. */
export function IntroPage() {
  const { data: session, isPending } = authClient.useSession()

  if (isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <Spinner className="size-6 text-muted-foreground" />
      </div>
    )
  }

  if (session) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="intro flex min-h-svh flex-col overflow-x-clip">
      <Header contentClassName={COLUMN} />

      <main className="flex-1 bg-muted/30">
        <section className="py-10 lg:py-12">
          <div className={cn(COLUMN, 'grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:items-center lg:gap-14')}>
            <div className="max-w-xl">
              <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">
                Put everything you’re studying in one notebook
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground sm:text-[17px]">
                Sourcebook pulls the text out of web pages, YouTube videos and
                PDFs, so you can read it all in one place.
              </p>
              <SignInButton />
            </div>

            <StudentScene />
          </div>
        </section>

        <section className="py-10 lg:py-14">
          <div
            className={cn(
              COLUMN,
              'grid gap-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] lg:items-center lg:gap-14',
            )}
          >
            <div className="max-w-xl lg:order-last">
              <h2 className="font-heading text-3xl font-semibold tracking-tight text-balance">
                Every source becomes text you can study
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground sm:text-[17px]">
                Add a link or a file. Sourcebook pulls out the text and keeps it
                in your notebook, next to everything else on the topic.
              </p>
            </div>

            <ImportAnimation />
          </div>
        </section>

        <section className="pt-4 pb-14 lg:pb-20">
          <div className={COLUMN}>
            <h2 className="font-heading text-3xl font-semibold tracking-tight">
              What you can add
            </h2>
            <ul className="mt-8 grid gap-8 md:grid-cols-3">
              {SOURCES.map((source) => (
                <li key={source.type} className="flex gap-4">
                  <span
                    style={{ backgroundColor: source.color }}
                    className="flex size-12 shrink-0 items-center justify-center rounded-lg text-[var(--intro-paper-ink)]"
                  >
                    <SourceTypeIcon type={source.type} className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-heading text-lg font-semibold">
                      {source.title}
                    </h3>
                    <p className="mt-1 leading-relaxed text-muted-foreground">
                      {source.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <Footer contentClassName={COLUMN} />
    </div>
  )
}

/** The server sends failed sign-ins back here with ?error=<code>. */
function getSignInMessage(errorCode: string | null) {
  if (!errorCode) return 'New here? This creates your account too.'
  if (errorCode === 'access_denied') {
    return 'Sign-in was cancelled. You can try again whenever you like.'
  }
  return 'Google sign-in didn’t finish. Please try again.'
}

function SignInButton() {
  const [searchParams] = useSearchParams()
  const { signIn, isStarting } = useGoogleSignIn()
  const errorCode = searchParams.get('error')

  return (
    <div className="mt-7">
      <Button
        onClick={signIn}
        disabled={isStarting}
        className="h-12 px-5 text-base"
      >
        {isStarting ? <Spinner /> : <LogInIcon />}
        Continue with Google
      </Button>
      <p
        role="status"
        className={cn(
          'mt-3 text-sm',
          errorCode ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {getSignInMessage(errorCode)}
      </p>
    </div>
  )
}
