import { useCallback, useState, useEffect, useRef } from 'react'
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Wind,
  Flower2,
} from 'lucide-react'
import { breaths, movements, warmups, paths } from '../../src/practices'
import { number } from '../../src/causes'
import { study, harmonicFilm, original } from '../../src/mentalphysics'
import { Mandala } from './Mandala'

const links = { target: '_blank', rel: 'noopener noreferrer' }

// Losing sight of the instructions should never silently advance a session.
function useTimer(blocked: boolean) {
  const anchor = useRef<HTMLDivElement>(null)
  const [elapsed, setElapsed] = useState(0)
  const [status, setStatus] = useState<'ready' | 'running' | 'paused'>('ready')
  const running = status === 'running'
  const run = useCallback((play: boolean) => setStatus(play ? 'running' : 'paused'), [])
  useEffect(() => {
    if (!running) return
    const pause = () => run(false)
    if (blocked || document.hidden) {
      pause()
      return
    }
    const start = performance.now()
    let count = 0
    const interval = setInterval(() => {
      const seconds = Math.floor((performance.now() - start) / 1000)
      if (seconds > count) {
        if (seconds - count > 1) pause()
        else setElapsed((n) => n + 1)
        count = seconds
      }
    }, 100)
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) pause()
    })
    observer.observe(anchor.current!)
    document.addEventListener('visibilitychange', pause)
    return () => {
      observer.disconnect()
      clearInterval(interval)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [running, blocked, run])
  return {
    anchor,
    elapsed,
    running,
    ready: status === 'ready',
    run,
    prepare: () => setElapsed(-12),
    reset: () => {
      setStatus('ready')
      setElapsed(0)
    },
  }
}
function SessionControls({
  timer,
  done,
  label,
}: {
  timer: ReturnType<typeof useTimer>
  done: boolean
  label: string
}) {
  return (
    <div className="sControls">
      <button
        className="sBtn"
        onClick={() => {
          if (done) timer.reset()
          if (!timer.running && innerWidth <= 760 && timer.anchor.current?.closest('.breathRoom'))
            timer.anchor.current?.closest('.sGuide')?.scrollIntoView({ block: 'start' })
          timer.run(!timer.running)
        }}
      >
        {timer.running ? (
          <Pause size={15} fill="currentColor" />
        ) : (
          <Play size={15} fill="currentColor" />
        )}
        {done ? 'Repeat' : timer.running ? 'Pause' : timer.ready ? label : 'Resume'}
      </button>
      <button className="sRound" onClick={timer.reset} aria-label="Reset timer">
        <RotateCcw size={17} />
      </button>
    </div>
  )
}
const types = ['Eight key breaths', 'Harmonic', 'Belly']
const seconds = 36
export function Breathe({ today, blocked }: { today: string; blocked: boolean }) {
  const [voice, chooseVoice] = useState('Dingle')
  const [personal, write] = useState<Record<number, string>>({})
  const [continuous, follow] = useState(false)
  const [mode, choose] = useState(0)
  const [index, select] = useState(0)
  const [completed, save] = useState<number[]>([])
  const timer = useTimer(blocked)
  const { elapsed, running, run } = timer
  const lesson = mode ? warmups[mode - 1] : breaths[index]
  const key = study[index]
  const own = voice === 'My words' && !!personal[index]?.trim()
  const message =
    mode || voice === 'HappyWorld' ? lesson.mantra : own ? personal[index].trim() : key.words
  const done = elapsed >= seconds
  const preparing = elapsed < 0
  const phase = elapsed % 12
  const rest = phase >= 6
  const start = timer.ready
  const cue = done
    ? 'Complete'
    : start
      ? 'Ready'
      : !running
        ? 'Paused'
        : preparing
          ? 'Settle in'
          : rest
            ? 'Breathe freely'
            : phase < 3
              ? 'Inhale'
              : 'Exhale'
  const round = Math.max(1, Math.min(3, 1 + Math.floor(elapsed / 12)))
  const action = done
    ? 'Stay still for one natural breath. What has changed?'
    : start
      ? 'Three rounds. After each exhale, breathe naturally and repeat the words below.'
      : !running
        ? 'Rest and breathe naturally.'
        : preparing
          ? 'Breathe naturally while you get ready for the next movement.'
          : rest
            ? 'Keep breathing normally as you repeat the mantra silently.'
            : phase < 3
              ? lesson.inhale
              : lesson.exhale
  useEffect(() => {
    try {
      const log = JSON.parse(localStorage.getItem('hw-soul') || 'null')
      save(log?.date === today && Array.isArray(log.lessons) ? log.lessons : [])
    } catch {
      save([])
    }
  }, [today])
  useEffect(() => {
    if (!done || !running) return
    if (continuous && mode === 0 && index < 7) {
      timer.prepare()
      select(index + 1)
    } else run(false)
    if (mode !== 0 || completed.includes(index)) return
    const lessons = [...completed, index]
    save(lessons)
    try {
      localStorage.setItem('hw-soul', JSON.stringify({ date: today, lessons }))
    } catch {}
  }, [done, running, index, mode, completed, run, today, continuous, timer])
  function go(n: number) {
    timer.reset()
    select(n)
    choose(0)
  }
  return (
    <section className="chapter breathRoom" id="breathe">
      <div className="sLabel">
        <Wind />
        01 &nbsp; / &nbsp; Mentalphysics
      </div>
      <div className="sHeading">
        <h2>The eight key breaths</h2>
        <div className="sOptions">
          {types.map((type, i) => (
            <button
              key={type}
              aria-pressed={i === mode}
              onClick={() => {
                timer.reset()
                choose(i)
              }}
            >
              {type}
            </button>
          ))}
        </div>
      </div>
      <p className="sBlurb">
        Edwin John Dingle taught as Ding Le Mei. In his spiritual practice, breath leads to stillness,
        then an affirmation gives the mind a place to rest. Start with one key. Return to it tomorrow
        before moving on.
      </p>
      <p className="sSafety">
        The timer guides a seated adaptation. Let the pace be optional. Never hold or force the breath.
        Stop if dizzy, uncomfortable or short of breath.
      </p>
      <div className="sGrid">
        <div className="sStudy">
          <div className="orbStage">
            <div
              className="breathOrb"
              key={mode + '-' + index + '-' + Number(start)}
              style={{ animationPlayState: running && !preparing ? 'running' : 'paused' }}
            >
              <Mandala index={mode ? 1 : index} />
            </div>
            <svg className="orbTrack" viewBox="0 0 200 200" fill="none" aria-hidden="true">
              <circle
                cx="100"
                cy="100"
                r="97"
                stroke="#c6c0ff59"
                strokeWidth=".4"
                strokeDasharray="1 2"
              />
              <circle
                cx="100"
                cy="100"
                r="97"
                pathLength="36"
                stroke="#ffccaa"
                strokeLinecap="round"
                strokeWidth="1"
                strokeDasharray={Math.max(0, elapsed) + ' 36'}
                transform="rotate(-90 100 100)"
              />
            </svg>
          </div>
          <div className="sTeaching" key={mode + '-' + index}>
            <div className="sLabel">{mode ? 'Preparation' : number(index + 1) + ' / ' + key.theme}</div>
            <p>
              {mode === 0
                ? key.lineage
                : mode === 1
                  ? 'Dingle’s Harmonic Breath alternates nostrils. This preparation keeps both nostrils open and uses the quality of evenness without retention.'
                  : 'Feel the easy rise and fall beneath your hand. Let a natural breath be enough before you try a movement.'}
            </p>
            <div className="sSources">
              {mode !== 2 && (
                <a
                  {...links}
                  onClick={() => {
                    if (running) run(false)
                  }}
                  href={mode === 1 ? harmonicFilm : key.film}
                >
                  <Play size={13} />
                  Watch the lesson
                </a>
              )}
              <a
                {...links}
                onClick={() => {
                  if (running) run(false)
                }}
                href={
                  mode === 1
                    ? original + 13
                    : mode === 2
                      ? 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/'
                      : key.reading
                }
              >
                {mode === 2
                  ? 'NHS guide'
                  : 'Read Dingle · p. ' + (mode === 1 ? 13 : key.source ? 178 : key.page)}{' '}
                ↗
              </a>
            </div>
          </div>
        </div>
        <div className="sGuide">
          {mode === 0 ? (
            <div className="sSteps" aria-label="Breath lessons">
              {breaths.map((x, i) => (
                <button
                  key={x.name}
                  onClick={() => go(i)}
                  aria-label={x.name + (completed.includes(i) ? ', completed' : '')}
                  aria-pressed={index === i}
                >
                  {completed.includes(i) ? <Check size={16} /> : number(i + 1)}
                </button>
              ))}
            </div>
          ) : (
            <div className="sLabel">Individual practice</div>
          )}
          <div className="sRead">
            <h3 key={lesson.name}>{lesson.name}</h3>
            <p>{lesson.start}</p>
            <div className="sTiming" ref={timer.anchor}>
              <div aria-live="polite" aria-atomic="true">
                <strong>{cue}</strong>
                <p>{action}</p>
              </div>
              <span>{preparing ? -elapsed + ' s' : number(round) + ' / 03'}</span>
            </div>
            <div className="sMantra">
              <div className="sLabel">
                {mode || voice === 'HappyWorld'
                  ? 'HappyWorld reflection'
                  : own
                    ? 'Your mantra'
                    : 'Dingle · affirmation excerpt'}
              </div>
              <blockquote dir="auto" className={rest && running ? 'isRest' : ''} aria-live="polite">
                “{message}”
              </blockquote>
              {!mode && (
                <div className="sWords" role="group" aria-label="Mantra source">
                  {['Dingle', 'HappyWorld', 'My words'].map((v) => (
                    <button key={v} aria-pressed={voice === v} onClick={() => chooseVoice(v)}>
                      {v}
                    </button>
                  ))}
                </div>
              )}
              {!mode && voice === 'My words' && (
                <input
                  aria-label="Your mantra for this breath"
                  placeholder="Write a mantra for this key"
                  maxLength={96}
                  value={personal[index] || ''}
                  onChange={(e) => write({ ...personal, [index]: e.target.value })}
                />
              )}
            </div>
          </div>
          <div className="sActions">
            <SessionControls timer={timer} done={done} label="Start breathing" />
            {mode ? (
              <button className="sText" onClick={() => go(0)}>
                Start course <ArrowRight />
              </button>
            ) : index === 7 ? (
              <a className="sText" href="#stretch">
                Stretch <ArrowDown />
              </a>
            ) : (
              <button className="sText" onClick={() => go(index + 1)}>
                Next breath <ChevronRight />
              </button>
            )}
          </div>
          {!mode && (
            <label className="sAuto">
              <input type="checkbox" checked={continuous} onChange={(e) => follow(e.target.checked)} />
              Continue automatically through breath 8
            </label>
          )}
          <details className="breathPrep">
            <summary>Preview the movement</summary>
            <p>
              <strong>Inhale · 3 sec</strong> &nbsp; {lesson.inhale}
            </p>
            <p>
              <strong>Exhale · 3 sec</strong> &nbsp; {lesson.exhale}
            </p>
            <p>
              <strong>Rest · 6 sec</strong> &nbsp; Breathe normally and repeat the mantra in your mind.
            </p>
          </details>
        </div>
      </div>
      {!mode && (
        <div className="sContemplate" key={index}>
          <div className="sLabel">After the breath · {key.theme}</div>
          <p>{key.prompt}</p>
          <span>{completed.length} of 8 keys practiced today</span>
        </div>
      )}
      <details className="notes">
        <summary>Edwin John Dingle, the mantras and the source lessons</summary>
        <p>
          Edwin John Dingle, also known as Ding Le Mei, was an English journalist who founded the
          Institute of Mentalphysics. His teaching paired movement and breathing with spiritual
          reflection. The lesson names and order come from his tradition. They describe spiritual themes
          and make no promise of a health benefit.
        </p>
        <p>
          The study notes summarize the original gestures. The video links open the corresponding
          Illuminating Lives lessons online. The videos and historical book describe more strenuous
          practices. View them for study and seek a qualified teacher before trying the historical
          methods. Our seated version uses smaller movements and omits forceful breathing and breath
          retention. Try one lesson after waking, then work toward all eight at your own pace. Each
          round offers three seconds in, three seconds out and six seconds of natural breathing. During
          this interval repeat a short excerpt from the relaxation passage, a HappyWorld reflection or
          your own phrase. Dingle’s full affirmations are longer. Key four cites his 1948 Preceptor
          Course, the others his Science of Mentalphysics. Personal words last until you leave this
          page. With automatic progression, take twelve seconds between lessons to breathe normally and
          read the next instructions. Pause anytime. Check marks last until midnight Eastern on this
          device.
        </p>
        <div>
          <a {...links} href="https://en.wikipedia.org/wiki/Edwin_Dingle">
            Biography
          </a>
          <a
            {...links}
            href="https://iapsop.com/archive/materials/wing_lessons/1930__dingle___science_of_mentalphysics.pdf"
          >
            Dingle’s original lessons (PDF)
          </a>
          <a
            {...links}
            href="https://www.illuminatinglives.com/dvd-of-ding-le-mei-original-breathwork/"
          >
            Illuminating Lives course
          </a>
          <a
            {...links}
            href="https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/"
          >
            NHS breathing guide
          </a>
        </div>
      </details>
      <a href="#stretch" className="sNext">
        Continue to movement <ArrowDown size={16} />
      </a>
    </section>
  )
}

export function Stretch({ blocked }: { blocked: boolean }) {
  const [index, select] = useState(0)
  const [path, setPath] = useState(0)
  const sequence = paths[path]
  const place = sequence.poses.indexOf(index)
  const [other, swap] = useState(false)
  const timer = useTimer(blocked)
  const { elapsed, running, run } = timer
  const pose = movements[index]
  const done = elapsed >= pose.seconds
  function go(n: number) {
    select(n)
    timer.reset()
    swap(false)
  }
  useEffect(() => {
    if (done) run(false)
  }, [done, run])
  return (
    <section id="stretch" className="chapter movement">
      <div className="sLabel">
        <Flower2 />
        02 &nbsp; / &nbsp; The body
      </div>
      <div className="sHeading">
        <h2>Yin yoga &amp; mobility</h2>
      </div>
      <p className="sBlurb">
        In Yin, settle at the first gentle sensation. Let the muscles soften. Leave the pose slowly,
        then pause to feel its echo. Stop for pain, tingling or numbness. If pregnant, recovering from
        surgery or managing an injury or condition, get individual advice first.
      </p>
      <div className="sPaths" role="group" aria-label="Choose a movement practice">
        {paths.map((p, i) => (
          <button
            key={p.name}
            aria-pressed={i === path}
            onClick={() => {
              setPath(i)
              go(p.poses[0])
            }}
          >
            {p.name}
          </button>
        ))}
      </div>
      <p className="sPathNote">{sequence.description}</p>
      <div className="sOptions areas">
        {sequence.poses.map((i) => {
          const m = movements[i]
          return (
            <button aria-pressed={index === i} key={m.area} onClick={() => go(i)}>
              {path ? m.name : m.area}
            </button>
          )
        })}
      </div>
      <div className="sGrid">
        <div className="posePanel">
          <img
            key={index}
            src={'/soul/stretch-' + index + '.webp'}
            alt={pose.name}
            width="512"
            height="345"
          />
          <div className="sControls">
            <button
              className="sRound"
              onClick={() =>
                go(sequence.poses[(place + sequence.poses.length - 1) % sequence.poses.length])
              }
              aria-label="Previous exercise"
            >
              <ChevronLeft />
            </button>
            <span>
              {number(place + 1)} &nbsp; / &nbsp; {number(sequence.poses.length)}
            </span>
            <button
              className="sRound"
              aria-label="Next exercise"
              onClick={() => go(sequence.poses[(place + 1) % sequence.poses.length])}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="sGuide" key={index}>
          <div className="sLabel">
            {pose.kind}{' '}
            {pose.seconds > 0 && ' • ' + pose.seconds + ' sec' + (pose.swap ? ' each side' : '')}
          </div>
          <h3>{pose.name}</h3>
          <p className="sBenefit">
            <strong>Benefit</strong> {pose.benefit}
          </p>
          <ol>
            {pose.steps.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
          <p className="sCare">{pose.care}</p>
          <div ref={timer.anchor}>
            {pose.seconds > 0 && (
              <>
                <div role="status" className="sStatus">
                  {done
                    ? pose.swap && !other
                      ? pose.swap
                      : 'Release slowly. Rest in a comfortable position.'
                    : other
                      ? 'Second side'
                      : pose.swap
                        ? 'First side'
                        : ''}
                </div>
                <div className="sActions">
                  {done && pose.swap && !other ? (
                    <button
                      className="sBtn"
                      onClick={() => {
                        timer.reset()
                        swap(true)
                      }}
                    >
                      Switch sides <ArrowRight size={16} />
                    </button>
                  ) : (
                    <SessionControls timer={timer} done={done} label="Start timer" />
                  )}
                  <span className="sClock">{number(Math.max(0, pose.seconds - elapsed))} s</span>
                </div>
              </>
            )}
            {path > 0 && (!pose.seconds || (done && (!pose.swap || other))) && (
              <div className="sRelease">
                {place + 1 < sequence.poses.length ? (
                  <button className="sText" onClick={() => go(sequence.poses[place + 1])}>
                    When ready · {movements[sequence.poses[place + 1]].name} <ArrowRight />
                  </button>
                ) : (
                  <a className="sText" href="#reflect">
                    Close with reflection <ArrowDown />
                  </a>
                )}
              </div>
            )}
            {pose.reference && (
              <a
                {...links}
                className="sAsana"
                href={'https://yinyoga.com/yinsights/' + pose.reference + '/'}
              >
                Yin Yoga pose guide ↗
              </a>
            )}
          </div>
        </div>
      </div>
      <details className="notes">
        <summary>Movement, pelvic health and safety</summary>
        <p>
          These short introductions mix supported Yin shapes with gentle mobility. The pelvic section
          covers relaxation and muscle support for women and men. These exercises do not strengthen
          reproductive organs or treat fertility problems. Tight pelvic muscles may need relaxation.
          Seek advice before trying lifts, especially if you have pelvic symptoms.
        </p>
        <div>
          <a {...links} href="https://yinyoga.com/yinsights/yin-yoga-asanas/">
            Yin Yoga pose library
          </a>
          <a {...links} href="https://www.nccih.nih.gov/health/yoga-effectiveness-and-safety/">
            NIH yoga safety
          </a>
          <a
            {...links}
            href="https://www.ruh.nhs.uk/patients/patient_information/PHY046_Relaxing_the_Pelvic_Floor.pdf"
          >
            NHS pelvic relaxation (PDF)
          </a>
          <a
            {...links}
            href="https://www.niddk.nih.gov/health-information/urologic-diseases/kegel-exercises"
          >
            NIDDK pelvic floor guide
          </a>
        </div>
      </details>
      <a href="#reflect" className="sNext">
        Today’s reflection <ArrowDown size={16} />
      </a>
    </section>
  )
}
