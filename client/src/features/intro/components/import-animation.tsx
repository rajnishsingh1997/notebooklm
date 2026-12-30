import { useLayoutEffect, useRef } from 'react'
import type { CSSProperties, ReactNode, Ref } from 'react'
import { SourceTypeIcon } from '@/features/sources/components/source-type-icon'
import { cn } from '@/lib/utils'
import { useAnimationPhase } from '../hooks/use-animation-phase'

const EXAMPLES = [
  {
    type: 'WEBSITE',
    color: 'var(--intro-website)',
    status: 'Reading a web page',
    text: 'The Moon’s gravity raises a bulge in the ocean on the side of the Earth facing it.',
  },
  {
    type: 'YOUTUBE',
    color: 'var(--intro-youtube)',
    status: 'Reading a video’s captions',
    text: 'A second bulge forms on the far side, so most coasts get two high tides a day.',
  },
  {
    type: 'PDF',
    color: 'var(--intro-pdf)',
    status: 'Reading a PDF',
    text: 'When the Sun and Moon line up, their pulls add together and make spring tides.',
  },
] as const

/*
 * Phase 0 is an empty notebook. After that each source takes two phases: an odd
 * one where its passage is highlighted, then an even one where it flies into
 * the notebook.
 */
const LAST_PHASE = EXAMPLES.length * 2
const FLIGHT_MS = 950

function phaseDuration(phase: number) {
  if (phase === 0) return 900
  if (phase === LAST_PHASE) return 5000
  return phase % 2 === 1 ? 1500 : 1300
}

/** Shows text being lifted out of three kinds of source into one notebook. */
export function ImportAnimation() {
  const { phase, reducedMotion } = useAnimationPhase(
    LAST_PHASE,
    phaseDuration,
  )
  const passageRefs = useRef<(HTMLElement | null)[]>([])
  const noteRefs = useRef<(HTMLElement | null)[]>([])

  const activeIndex = Math.min(
    Math.floor(Math.max(phase - 1, 0) / 2),
    EXAMPLES.length - 1,
  )
  const landedCount = Math.floor(phase / 2)

  // Start the note where its passage sits in the source, then let it travel to
  // its own place. Measuring keeps this correct at every screen size.
  useLayoutEffect(() => {
    if (reducedMotion || phase === 0 || phase % 2 === 1) return
    const index = phase / 2 - 1
    const passage = passageRefs.current[index]
    const note = noteRefs.current[index]
    if (!passage || !note) return

    const from = passage.getBoundingClientRect()
    const to = note.getBoundingClientRect()
    const x = from.left + from.width / 2 - (to.left + to.width / 2)
    const y = from.top + from.height / 2 - (to.top + to.height / 2)

    const flight = note.animate(
      [
        { transform: `translate(${x}px, ${y}px) rotate(-2deg)` },
        {
          transform: `translate(${x * 0.45}px, ${y * 0.45 - 36}px) rotate(3deg) scale(1.05)`,
          offset: 0.5,
        },
        { transform: 'none' },
      ],
      { duration: FLIGHT_MS, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
    )
    return () => flight.cancel()
  }, [phase, reducedMotion])

  const status =
    phase === 0
      ? 'An empty notebook'
      : phase === LAST_PHASE
        ? 'Three sources, one notebook'
        : EXAMPLES[activeIndex].status

  const sourceProps = (index: number) => ({
    index,
    active: phase > 0 && phase < LAST_PHASE && index === activeIndex,
    front: index === activeIndex,
    marked: phase >= index * 2 + 1,
    passageRef: (element: HTMLElement | null) => {
      passageRefs.current[index] = element
    },
  })

  return (
    <div>
      <p className="sr-only">
        Animation: a passage is highlighted in a web page, a YouTube video and a
        PDF, and each one moves into a single notebook.
      </p>

      <div
        aria-hidden="true"
        className="grid gap-8 text-[var(--intro-paper-ink)] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] sm:items-center sm:gap-6 xl:gap-10"
      >
        {/* A pile on phones, a loose column on wider screens. */}
        <div className="grid items-center px-3 sm:gap-4 sm:px-0">
          <WebPage {...sourceProps(0)} />
          <Video {...sourceProps(1)} />
          <PdfPage {...sourceProps(2)} />
        </div>

        <div className="relative z-30 mr-9">
          {EXAMPLES.map((example, index) => (
            <span
              key={example.type}
              style={{
                backgroundColor: example.color,
                top: `${14 + index * 27}%`,
              }}
              className={cn(
                'absolute -right-9 flex h-12 w-12 items-center justify-end rounded-r-lg pr-2.5 transition-transform duration-500 motion-reduce:transition-none',
                landedCount > index
                  ? 'translate-x-0 delay-700'
                  : '-translate-x-10',
              )}
            >
              <SourceTypeIcon type={example.type} />
            </span>
          ))}

          {/* The cover sits over the tabs, which slide out from behind it. */}
          <div className="relative rounded-r-2xl rounded-l-md bg-[var(--intro-cover)] py-2 pr-2 pl-5">
            <div className="rounded-r-xl rounded-l-sm bg-[var(--intro-paper)] px-5 pt-5 pb-7 sm:min-h-[25rem] xl:px-7 xl:pt-7">
              <p className="border-b border-[var(--intro-line)] pb-3 font-heading text-2xl font-semibold tracking-tight">
                How tides work
              </p>
              <div className="mt-5 space-y-5">
                {EXAMPLES.map((example, index) => (
                  <p
                    key={example.type}
                    ref={(element) => {
                      noteRefs.current[index] = element
                    }}
                    className={cn(
                      'text-[15px] leading-[1.6] xl:text-base xl:leading-[1.6]',
                      landedCount > index
                        ? 'opacity-100'
                        : 'opacity-0 transition-opacity duration-500',
                    )}
                  >
                    <Mark color={example.color} marked>
                      {example.text}
                    </Mark>
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <p aria-hidden="true" className="mt-4 text-sm font-medium">
        {status}
      </p>
    </div>
  )
}

type MarkProps = {
  color: string
  marked: boolean
  children: ReactNode
  ref?: Ref<HTMLElement>
}

function Mark({ color, marked, children, ref }: MarkProps) {
  return (
    <span
      ref={ref}
      data-marked={marked}
      style={{ '--mark': color } as CSSProperties}
      className="intro-mark"
    >
      {children}
    </span>
  )
}

type SourceProps = {
  index: number
  /** Its passage is being read or moved right now. */
  active: boolean
  /** On top of the pile on phones. */
  front: boolean
  marked: boolean
  passageRef: Ref<HTMLElement>
}

const RESTING = [
  '-rotate-3 sm:-rotate-2 sm:-translate-x-1',
  'rotate-2 sm:rotate-1 sm:translate-x-3',
  'rotate-6 sm:-rotate-1 sm:-translate-x-1',
]

function SourceFrame({
  index,
  active,
  front,
  className,
  children,
}: Pick<SourceProps, 'index' | 'active' | 'front'> & {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'relative col-start-1 row-start-1 overflow-hidden rounded-xl border border-[var(--intro-line)] shadow-md transition-transform duration-500 ease-out motion-reduce:transition-none sm:row-start-auto',
        front ? 'z-20' : 'z-10',
        active ? 'rotate-0 scale-[1.04]' : RESTING[index],
        className,
      )}
    >
      {children}
    </div>
  )
}

function WebPage({ marked, passageRef, ...frame }: SourceProps) {
  return (
    <SourceFrame {...frame} className="bg-[var(--intro-paper)]">
      <div className="flex items-center gap-1.5 border-b border-[var(--intro-line)] px-3 py-2">
        <span className="size-2 rounded-full bg-black/20" />
        <span className="size-2 rounded-full bg-black/20" />
        <span className="size-2 rounded-full bg-black/20" />
        <span className="ml-1.5 h-3.5 flex-1 rounded-full bg-black/8" />
      </div>
      <svg
        viewBox="0 0 300 54"
        preserveAspectRatio="xMidYMid slice"
        className="block h-14 w-full"
      >
        <rect width="300" height="54" fill="#cfeaff" />
        <circle cx="236" cy="17" r="10" fill="#fff" />
        <path d="M0 33q25-13 50 0t50 0 50 0 50 0 50 0 50 0v21H0z" fill="#4da3e8" />
        <path d="M0 43q30-11 60 0t60 0 60 0 60 0 60 0v11H0z" fill="#1766b0" />
      </svg>
      <p className="px-4 pt-3 pb-4 text-[13px] leading-[1.55]">
        <Mark ref={passageRef} color="var(--intro-website)" marked={marked}>
          {EXAMPLES[0].text}
        </Mark>
      </p>
    </SourceFrame>
  )
}

function Video({ marked, passageRef, ...frame }: SourceProps) {
  return (
    <SourceFrame {...frame} className="bg-[var(--intro-paper)]">
      <svg
        viewBox="0 0 300 92"
        preserveAspectRatio="xMidYMid slice"
        className="block h-22 w-full bg-[#10162b]"
      >
        <g fill="#fff" opacity=".6">
          <circle cx="28" cy="20" r="1.2" />
          <circle cx="66" cy="66" r="1" />
          <circle cx="196" cy="16" r="1.2" />
          <circle cx="278" cy="70" r="1" />
        </g>
        {/* The Earth with a tidal bulge on both sides, and the Moon. */}
        <ellipse cx="124" cy="46" rx="48" ry="31" fill="#4da3e8" />
        <circle cx="124" cy="46" r="27" fill="#1766b0" />
        <path
          d="M106 34q12-12 24-6 2 8-8 10-4 10-12 6zM128 52q14-6 18 2-4 12-14 14-8-6-4-16z"
          fill="#7fd08d"
        />
        <circle cx="236" cy="46" r="12" fill="#e9e6da" />
        <circle cx="232" cy="43" r="2.6" fill="#c4c0b2" />
        <circle cx="240" cy="50" r="2" fill="#c4c0b2" />
      </svg>
      <div className="h-1 bg-[#3b4362]">
        <div
          className={cn(
            'h-full origin-left bg-[#ff5c86] motion-reduce:transition-none',
            marked ? 'scale-x-100' : 'scale-x-[.12]',
            marked && 'transition-transform duration-[2500ms] ease-linear',
          )}
        />
      </div>
      <p className="px-4 pt-3 pb-4 text-[13px] leading-[1.55]">
        <Mark ref={passageRef} color="var(--intro-youtube)" marked={marked}>
          {EXAMPLES[1].text}
        </Mark>
      </p>
    </SourceFrame>
  )
}

function PdfPage({ marked, passageRef, ...frame }: SourceProps) {
  return (
    <SourceFrame
      {...frame}
      className="rounded-sm bg-[var(--intro-paper)] [clip-path:polygon(0_0,calc(100%_-_26px)_0,100%_26px,100%_100%,0_100%)]"
    >
      <span className="absolute top-0 right-0 size-[26px] rounded-bl-md bg-black/20" />
      <div className="flex items-center gap-4 px-4 pt-4">
        <span className="rounded-sm bg-[#d92d20] px-1.5 py-0.5 text-[13px] leading-tight font-bold text-white">
          PDF
        </span>
        {/* Sun, Moon and Earth in a line. */}
        <svg viewBox="0 0 160 36" className="h-9 min-w-0 flex-1 pr-6">
          <path d="M20 18H144" stroke="#1b1b1b" strokeDasharray="3 4" />
          <circle cx="20" cy="18" r="15" fill="#ffb300" />
          <circle cx="94" cy="18" r="5" fill="#8d8a80" />
          <circle cx="140" cy="18" r="10" fill="#1766b0" />
        </svg>
      </div>
      <p className="px-4 pt-3 pb-5 text-[13px] leading-[1.55]">
        <Mark ref={passageRef} color="var(--intro-pdf)" marked={marked}>
          {EXAMPLES[2].text}
        </Mark>
      </p>
    </SourceFrame>
  )
}
