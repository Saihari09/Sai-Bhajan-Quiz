import { useState } from 'react'
import { useDailyBundle } from '../hooks/useDailyBundle'
import { LoadingOrRetry } from '../components/v2/LoadingOrRetry'
import { useProgressStore } from '../store/progressStore'
import { useToastStore } from '../store/toastStore'
import { useClip, type ClipStage } from '../hooks/useClip'
import { BhajanPicker } from '../components/v2/BhajanPicker'
import { NextGameBar } from '../components/v2/NextGameBar'
import { useGameTimer } from '../hooks/useGameTimer'
import { formatSeconds } from '../lib/dateUtils'
import { startSyllableOf } from '../lib/antakshari'
import { normalize } from '../lib/textNorm'
import { DEITY_OPTIONS } from '../types/bhajan'
import { trackEvent } from '../lib/analytics'
import type { Bhajan } from '../types/bhajan'
import { DayLink } from '../components/v2/DayLink'

// Tester feedback: 2s was too hard on instrumentals — 5/10/13 is kinder.
const STAGES: { sprite: ClipStage; seconds: number; points: number }[] = [
  { sprite: 's5', seconds: 5, points: 100 },
  { sprite: 's10', seconds: 10, points: 80 },
  { sprite: 's13', seconds: 13, points: 60 },
]
const REVEAL_POINTS = 40

export function HeardlePage() {
  const { bundle, bhajans, today, error, retry } = useDailyBundle()
  if (!bundle || bhajans.length === 0) {
    return <LoadingOrRetry error={error} retry={retry} />
  }
  return <HeardleGame key={today} bundle={bundle} bhajans={bhajans} today={today} />
}

function HeardleGame({
  bundle,
  bhajans,
  today,
}: {
  bundle: NonNullable<ReturnType<typeof useDailyBundle>['bundle']>
  bhajans: Bhajan[]
  today: string
}) {
  const answer = bundle.bhajan
  const savedResult = useProgressStore((s) => s.days[today]?.results['heardle'])
  const recordResult = useProgressStore((s) => s.recordResult)
  const showToast = useToastStore((s) => s.show)
  const { isLoaded, playingStage, play } = useClip(
    import.meta.env.BASE_URL + answer.audio.clipUrl,
    answer.heardleOffsetSec ?? 0,
  )

  const [stage, setStage] = useState(0)
  const [wrongGuesses, setWrongGuesses] = useState<Bhajan[]>([])
  // solvedAt: stage index it was named at, or 'reveal'
  const [solvedAt, setSolvedAt] = useState<number | 'reveal' | null>(savedResult ? 0 : null)
  const elapsed = useGameTimer()

  const done = solvedAt !== null || Boolean(savedResult)

  // No options anymore (tester feedback: four choices made round 1 too
  // easy). Every stage is recall by typing; longer clips bring hints.
  const answerDeityName =
    DEITY_OPTIONS.find((d) => d.tag === answer.deity)?.displayName ?? answer.deity
  const HINTS: string[] = [
    `It praises ${answerDeityName}`,
    `The title starts with “${startSyllableOf(answer)}…”`,
  ]

  const advance = () => {
    if (stage < STAGES.length - 1) {
      setStage(stage + 1)
    } else {
      setSolvedAt('reveal')
      recordResult(today, 'heardle', REVEAL_POINTS, elapsed())
      trackEvent('heardle_reveal', today)
      play('full')
    }
  }

  const guess = (b: Bhajan) => {
    if (done) return
    // Same-title entries (the library has duplicates, e.g. bhajan-045/099)
    // count as correct — the singer named the right bhajan.
    const isRight = b.id === answer.id || normalize(b.title) === normalize(answer.title)
    if (isRight) {
      const points = STAGES[stage].points
      setSolvedAt(stage)
      recordResult(today, 'heardle', points, elapsed())
      trackEvent('heardle_solve', today)
      play('full')
    } else {
      setWrongGuesses([...wrongGuesses, b])
      showToast('Not this one — try once more 🙏')
      advance()
    }
  }

  if (done) {
    const points = savedResult?.points ?? (solvedAt === 'reveal' ? REVEAL_POINTS : STAGES[solvedAt as number].points)
    const deity = DEITY_OPTIONS.find((d) => d.tag === answer.deity)
    return (
      <div className="flex flex-col gap-4 px-4 py-5">
        <NextGameBar today={today} current="heardle" />
        <div className="flex flex-col items-center gap-4 py-1 text-center">
        <p className="text-4xl">🌸</p>
        <p className="text-base uppercase tracking-wide text-ink-soft">Today's bhajan</p>
        <h2 className="font-display text-3xl leading-tight text-maroon">{answer.title}</h2>
        <p className="text-lg text-ink-soft">
          {bundle.family.emoji} {deity?.displayName ?? answer.deity} · {points} points
          {savedResult?.seconds != null && ` · ⏱ ${formatSeconds(savedResult.seconds)}`}
        </p>
        <button
          onClick={() => play('full')}
          disabled={!isLoaded}
          className="min-h-14 rounded-full bg-turmeric-deep px-8 py-3.5 text-xl font-semibold text-paper disabled:opacity-50"
        >
          {playingStage ? '🎵 Playing…' : '▶ Play the melody'}
        </button>
        <DayLink
          to="/bhajan"
          className="min-h-12 rounded-full border-2 border-gold bg-paper px-6 py-3 text-lg font-semibold text-turmeric-deep"
        >
          Sing along with the lyrics 🎶
        </DayLink>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 px-4 py-5">
      <div className="text-center">
        <h2 className="font-display text-2xl text-maroon">Guess the Bhajan</h2>
        <p className="text-lg text-ink-soft">Listen, then name it from memory</p>
      </div>

      {/* Stage bar — every pill is tappable: jump to a longer clip anytime */}
      <div className="flex justify-center gap-2" aria-label={`Clip length: ${STAGES[stage].seconds} seconds`}>
        {STAGES.map((s, i) => (
          <button
            key={s.sprite}
            onClick={() => {
              if (i > stage) setStage(i)
              play(s.sprite)
            }}
            disabled={!isLoaded}
            className={`min-h-11 rounded-full px-3.5 py-1 text-base font-semibold disabled:opacity-50 ${
              i === stage
                ? 'bg-turmeric-deep text-paper'
                : i < stage
                  ? 'bg-line text-ink-soft line-through'
                  : 'border-2 border-turmeric bg-ivory text-turmeric-deep'
            }`}
            aria-label={`Play the ${s.seconds}-second clip (worth ${s.points} points)`}
          >
            ▶ {s.seconds}s · {s.points}
          </button>
        ))}
      </div>

      <button
        onClick={() => play(STAGES[stage].sprite)}
        disabled={!isLoaded}
        className="mx-auto min-h-16 rounded-full bg-turmeric-deep px-10 py-4 text-2xl font-semibold text-paper shadow disabled:opacity-50"
      >
        {playingStage ? '🎵 Listening…' : `▶ Play ${STAGES[stage].seconds}s clip`}
      </button>
      <p className="text-center text-base text-ink-soft">Replay as many times as you like — it's free</p>

      {/* Hints unlock with the longer clips — recall stays the only way in */}
      {stage > 0 && (
        <div className="flex flex-col gap-1.5 rounded-2xl border border-gold bg-ivory px-4 py-3">
          {HINTS.slice(0, stage).map((h, i) => (
            <p key={i} className="text-lg text-ink">
              💡 {h}
            </p>
          ))}
        </div>
      )}

      <BhajanPicker
        bhajans={bhajans}
        onSelect={guess}
        excludeIds={wrongGuesses.map((b) => b.id)}
        hideDeity
        placeholder="Type the bhajan's name…"
      />
      <p className="-mt-2 text-center text-base text-ink-soft">
        From memory: type a few letters, then <b>tap the bhajan's name in the list</b>
      </p>

      {wrongGuesses.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {wrongGuesses.map((b) => (
            <p key={b.id} className="rounded-xl bg-ivory px-4 py-2 text-lg text-ink-soft">
              🙏 {b.title}
            </p>
          ))}
        </div>
      )}

      <button onClick={advance} className="min-h-12 text-lg text-turmeric-deep underline">
        {stage < STAGES.length - 1
          ? `Unlock the ${STAGES[stage + 1].seconds}s clip + a hint (${STAGES[stage + 1].points} pts)`
          : `Reveal the bhajan (${REVEAL_POINTS} pts)`}
      </button>
    </div>
  )
}
