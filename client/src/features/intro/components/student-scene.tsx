import type { CSSProperties, ReactNode } from 'react'
import { useAnimationPhase } from '../hooks/use-animation-phase'

/*
 * Phase 0: the sources float beside the student. Phases 1 to 3: each source
 * lands in the notebook. Phase 4: the student looks up, having understood it.
 */
const LAST_PHASE = 4
const STATUSES = [
  'Sources to study',
  'Reading a web page',
  'Reading a video transcript',
  'Reading a PDF',
  'Now it makes sense',
]

function phaseDuration(phase: number) {
  if (phase === 0) return 1400
  return phase === LAST_PHASE ? 6000 : 2000
}

/** A student works through three sources until the topic makes sense. */
export function StudentScene() {
  const { phase } = useAnimationPhase(
    LAST_PHASE,
    phaseDuration,
  )
  const understood = phase === LAST_PHASE

  return (
    <div>
      <p className="sr-only">
        Animation: a student at a desk reads a web page, a video transcript and
        a PDF in one notebook, then pictures how the Moon causes tides.
      </p>

      <svg
        viewBox="0 0 680 500"
        aria-hidden="true"
        className="student-scene block w-full"
        data-understood={understood}
      >
        <rect y="24" width="680" height="476" rx="28" fill="var(--muted)" />
        <ThoughtBubble />
        <DeskItems />

        {/* Body, behind the desk. */}
        <g className="scene-breathe">
          <path
            d="M214 420V326q0-52 52-64l34-8h40l34 8q52 12 52 64v94z"
            fill="#3f78d8"
          />
          <path d="M340 254l34 8q52 12 52 64v94h-46q10-96-40-166z" fill="#3365bd" />
          <path d="M296 214h48v42q-24 26-48 0z" fill="#a96c48" />
          <path d="M290 250q30 32 60 0l8 10q-38 40-76 0z" fill="#29549f" />
          <Head />
        </g>

        {/* Desk */}
        <path d="M44 396H636L672 470H8z" fill="#dba873" />
        <path d="M8 470H672V484q0 6-6 6H14q-6 0-6-6z" fill="#b9824f" />

        <Notebook phase={phase} />

        {/* Arms rest on the desk; the right hand writes. */}
        <path d="M236 318Q186 392 226 424" className="scene-arm" stroke="#3f78d8" />
        <ellipse cx="238" cy="430" rx="21" ry="14" fill="#c98a62" />
        <g className="scene-write">
          <path d="M404 318Q458 390 420 418" className="scene-arm" stroke="#3365bd" />
          <path d="M374 440L412 384" stroke="#ffb300" strokeWidth="8" strokeLinecap="round" />
          <path d="M374 440l3-11 7 5z" fill="#1b1b1b" />
          <ellipse cx="402" cy="420" rx="21" ry="15" fill="#c98a62" />
          <path d="M386 418q9-7 18-3" fill="none" stroke="#a96c48" strokeWidth="3" strokeLinecap="round" />
        </g>

        <SourceCards phase={phase} />
      </svg>

      <p aria-hidden="true" className="mt-4 text-sm font-medium">
        {STATUSES[phase]}
      </p>
    </div>
  )
}

function Head() {
  return (
    <g className="scene-head">
      {/* Hair behind the face, then the face with its shaded side. */}
      <path d="M258 172q-8-74 62-76 70 2 62 76 0 44-14 62H272q-14-18-14-62z" fill="#2b1f1d" />
      <path d="M274 160q0-36 46-36t46 36v22q0 48-46 52-46-4-46-52z" fill="#c98a62" />
      <path d="M352 134q14 9 14 26v22q0 48-46 52 36-22 32-100z" fill="#b67850" />
      <path d="M268 172q-2-60 54-62 52 4 50 62-10-10-14-28-36 6-58-12-6 28-32 40z" fill="#2b1f1d" />

      {/* Eyes: lowered while reading, open once it makes sense. */}
      <g className="scene-eyes-down" fill="none" stroke="#2b1f1d" strokeWidth="3.5" strokeLinecap="round">
        <path d="M290 184q8 6 16 0" />
        <path d="M334 184q8 6 16 0" />
      </g>
      <g className="scene-eyes-up">
        <ellipse cx="298" cy="180" rx="8" ry="8.5" fill="#fff" />
        <ellipse cx="342" cy="180" rx="8" ry="8.5" fill="#fff" />
        <circle cx="301" cy="177" r="5" fill="#2b1f1d" />
        <circle cx="345" cy="177" r="5" fill="#2b1f1d" />
      </g>
      <g className="scene-brows" fill="none" stroke="#2b1f1d" strokeWidth="4" strokeLinecap="round">
        <path d="M288 168q9-5 18-1" />
        <path d="M334 167q9-4 18 1" />
      </g>
      <path d="M320 186q-6 12 2 13" fill="none" stroke="#96593a" strokeWidth="3" strokeLinecap="round" />
      <path className="scene-eyes-down" d="M311 212q9 4 18 0" fill="none" stroke="#7a3f2a" strokeWidth="3" strokeLinecap="round" />
      <path className="scene-eyes-up" d="M306 208q14 16 28 0z" fill="#fff" stroke="#7a3f2a" strokeWidth="2.5" strokeLinejoin="round" />

      {/* Headphones */}
      <path d="M262 178q-6-88 58-88t58 88" fill="none" stroke="var(--intro-cover)" strokeWidth="9" />
      <rect x="250" y="164" width="22" height="42" rx="10" fill="#ff7f9f" />
      <rect x="368" y="164" width="22" height="42" rx="10" fill="#e8658a" />
    </g>
  )
}

/** The topic taking shape: the ocean's bulges follow the Moon. */
function ThoughtBubble() {
  return (
    <>
      <circle className="scene-thought" cx="402" cy="122" r="7" fill="var(--intro-paper)" stroke="var(--border)" strokeWidth="2" />
      <circle className="scene-thought delay-100" cx="426" cy="108" r="12" fill="var(--intro-paper)" stroke="var(--border)" strokeWidth="2" />
      <g className="scene-thought delay-200">
        <ellipse cx="548" cy="136" rx="112" ry="98" fill="var(--intro-paper)" stroke="var(--border)" strokeWidth="2" />
        <circle cx="548" cy="136" r="72" fill="none" stroke="#1b1b1b" strokeOpacity=".25" strokeWidth="2" strokeDasharray="3 7" />
        <g className="scene-orbit">
          <ellipse cx="548" cy="136" rx="50" ry="36" fill="#8ccbff" />
          <circle cx="620" cy="136" r="12" fill="#a5a196" />
          <circle cx="616" cy="133" r="3" fill="#87837a" />
        </g>
        <circle cx="548" cy="136" r="31" fill="#1766b0" />
        <path d="M526 124q12-15 29-8 1 9-10 12-4 11-13 7zM552 142q16-7 21 1-5 14-16 17-10-7-5-18z" fill="#7fd08d" />
      </g>
    </>
  )
}

function DeskItems() {
  return (
    <>
      {/* Pencil mug */}
      <path d="M480 370l-8-50M494 370v-60M506 370l10-46" stroke="#ffb300" strokeWidth="7" strokeLinecap="round" />
      <path d="M494 316v-6" stroke="#1b1b1b" strokeWidth="7" strokeLinecap="round" />
      <path d="M468 348h50l-4 58h-42z" fill="#ff7f9f" />
      <path d="M502 348h16l-4 58h-14z" fill="#e8658a" />

      {/* Books */}
      <rect x="532" y="378" width="104" height="26" rx="4" fill="#3365bd" />
      <rect x="540" y="352" width="88" height="26" rx="4" fill="#48b06a" />
      <rect x="534" y="328" width="96" height="24" rx="4" fill="var(--intro-cover)" />
      <path d="M548 328v24M556 352v26M548 378v26" stroke="#fff" strokeOpacity=".6" strokeWidth="5" />
    </>
  )
}

const NOTE_LINES = [
  { d: 'M250 416L304 420M246 428L304 432', color: 'var(--intro-website)' },
  { d: 'M242 441L303 445M336 420L382 416', color: 'var(--intro-youtube)' },
  { d: 'M336 432L370 429M337 445L366 443', color: 'var(--intro-pdf)' },
]

function Notebook({ phase }: { phase: number }) {
  return (
    <g>
      <path d="M206 462L240 398 320 406 400 398 434 462 320 474z" fill="#1b1b1b" />
      <path d="M216 456L246 402 320 410V466z" fill="#fff" />
      <path d="M424 456L394 402 320 410V466z" fill="#ececec" />
      <path d="M320 410V466" stroke="#1b1b1b" strokeOpacity=".3" strokeWidth="2" />
      {NOTE_LINES.map((line, index) => (
        <g key={line.d} fill="none" strokeLinecap="round">
          <path d={line.d} stroke="#1b1b1b" strokeOpacity=".14" strokeWidth="3" />
          <path
            d={line.d}
            pathLength={1}
            className="scene-line"
            data-drawn={phase > index}
            stroke={line.color}
            strokeWidth="8"
          />
        </g>
      ))}
    </g>
  )
}

function SourceCards({ phase }: { phase: number }) {
  return (
    <>
      <FlyingCard landed={phase > 0} x={232} y={320}>
        <rect x="26" y="62" width="126" height="88" rx="10" fill="#fff" />
        <path d="M26 84h126v28H26z" fill="#cfeaff" />
        <path d="M26 100q16-9 32 0t32 0 32 0 30 0v16H26z" fill="#4da3e8" />
        <g fill="#1b1b1b" fillOpacity=".25">
          <circle cx="38" cy="73" r="3.5" />
          <circle cx="49" cy="73" r="3.5" />
          <circle cx="60" cy="73" r="3.5" />
        </g>
        <path d="M38 128h98M38 139h66" stroke="var(--intro-website)" strokeWidth="6" strokeLinecap="round" />
      </FlyingCard>

      <FlyingCard landed={phase > 1} x={202} y={212} delay="-1.6s">
        <rect x="56" y="170" width="126" height="88" rx="10" fill="#10162b" />
        <circle cx="119" cy="205" r="19" fill="#fff" />
        <path d="M113 195l16 10-16 10z" fill="#10162b" />
        <path d="M70 243h98" stroke="#fff" strokeOpacity=".3" strokeWidth="6" strokeLinecap="round" />
        <path d="M70 243h52" stroke="var(--intro-youtube)" strokeWidth="6" strokeLinecap="round" />
      </FlyingCard>

      <FlyingCard landed={phase > 2} x={232} y={98} delay="-3.1s">
        <path d="M48 278h60l22 22v82q0 6-6 6H48q-6 0-6-6v-98q0-6 6-6z" fill="#fff" />
        <path d="M108 278l22 22h-16q-6 0-6-6z" fill="#1b1b1b" fillOpacity=".25" />
        <rect x="54" y="292" width="34" height="16" rx="3" fill="#d92d20" />
        <path d="M56 326h60M56 342h60M56 358h36" stroke="var(--intro-pdf)" strokeWidth="6" strokeLinecap="round" />
      </FlyingCard>
    </>
  )
}

function FlyingCard({
  landed,
  x,
  y,
  delay,
  children,
}: {
  landed: boolean
  /** Distance from the card to the notebook. */
  x: number
  y: number
  delay?: string
  children: ReactNode
}) {
  return (
    <g
      className="scene-card"
      data-landed={landed}
      style={{ '--x': `${x}px`, '--y': `${y}px` } as CSSProperties}
    >
      <g className="scene-float" style={{ animationDelay: delay }}>
        {children}
      </g>
    </g>
  )
}
