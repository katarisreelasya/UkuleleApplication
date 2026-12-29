import { useState } from 'react'
import { ChordDiagram, MARKS } from '../components/ChordDiagram'
import { STRINGS } from '../components/Fretboard'
import { Icon } from '../components/Icon'
import { sameChord } from '../learn/master'
import { NeckPicker } from '../learn/MasterTest'
import { strum } from '../sound'
import { usePlayer } from '../store'
import type { Chord } from '../types'
import { keepBest, useMarks } from './marks'
import { LENGTH, LEVELS, makeQuiz, QUIZZES, type Level, type Question, type QuizId } from './quiz'

const OPEN = [0, 0, 0, 0]
const bestId = (id: QuizId, level: Level) => `quiz-${id}-${level}`

export function ChordQuiz({ chords }: { chords: Chord[] }) {
  const best = useMarks((s) => s.best)
  const [level, setLevel] = useState<Level>('easy')
  const [quiz, setQuiz] = useState<{ id: QuizId; questions: Question[]; run: number }>()
  if (!chords.length) return <p>Loading…</p>
  const start = (id: QuizId) => setQuiz((now) => ({ id, questions: makeQuiz(id, level, chords), run: (now?.run ?? 0) + 1 }))

  if (quiz) {
    return (
      <Questions
        key={quiz.run} name={QUIZZES.find((q) => q.id === quiz.id)!.name} questions={quiz.questions}
        onScore={(score) => keepBest(bestId(quiz.id, level), score)} onAgain={() => start(quiz.id)} onLeave={() => setQuiz(undefined)}
      />
    )
  }
  return (
    <section aria-label="Choose a quiz" className="space-y-4">
      <div role="group" aria-label="Chords to ask about" className="flex flex-wrap gap-2">
        {(Object.keys(LEVELS) as Level[]).map((l) => <button key={l} className="button h-12 px-6 text-base" aria-pressed={l === level} onClick={() => setLevel(l)}>{LEVELS[l]}</button>)}
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {QUIZZES.map((q) => {
          const score = best[bestId(q.id, level)]
          return (
            <li key={q.id}>
              <button className="panel flex h-full w-full cursor-pointer items-center gap-4 p-5 text-left hover:border-accent" onClick={() => start(q.id)}>
                <span className="tile grid size-14 shrink-0 place-items-center rounded-2xl"><Icon name={q.id === 'name' ? 'chords' : q.id === 'place' ? 'bars' : q.id === 'ear' ? 'sound' : 'question'} className="size-8" /></span>
                <span>
                  <strong className="block text-xl">{q.name}</strong>
                  <span className="text-muted">{q.about}</span>
                  {score !== undefined && <span className="block font-semibold text-accent">Best: {score} of {LENGTH}</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

interface QuestionsProps { name: string; questions: Question[]; onScore: (score: number) => void; onAgain: () => void; onLeave: () => void }

function Questions({ name, questions, onScore, onAgain, onLeave }: QuestionsProps) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string>()
  const [frets, setFrets] = useState(OPEN)
  const [answers, setAnswers] = useState<boolean[]>([])
  const over = index >= questions.length
  const score = answers.filter(Boolean).length

  if (over) {
    const missed = [...new Map(questions.filter((_, i) => !answers[i]).map((q) => [q.chord.name, q.chord])).values()]
    return (
      <section aria-label={name} className="stage space-y-5 p-6 text-center">
        <p className="text-5xl font-bold tabular-nums">{score} of {questions.length}</p>
        <p className="text-xl">{score === questions.length ? 'Perfect! You know these chords.' : score >= 7 ? 'Well done!' : 'Good practice. Have another look at the ones below, then try again.'}</p>
        {missed.length > 0 && (
          <div>
            <h4 className="mb-3 text-lg font-semibold">Chords to look at again</h4>
            <ul className="flex flex-wrap justify-center gap-4">
              {missed.map((c) => <li key={c.name} className="w-44"><p className="mb-1 text-xl font-bold">{c.label}</p><ChordDiagram {...c} leftHanded={leftHanded} plucked={[]} onPluck={() => strum(c.frets)} /></li>)}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <button className="button button-primary h-12 px-6 text-base" onClick={onAgain}>Play again</button>
          <button className="button h-12 px-6 text-base" onClick={onLeave}>Other quizzes</button>
        </div>
      </section>
    )
  }

  const { kind, chord, options } = questions[index]
  const checked = answers.length > index
  const right = answers[index]

  function submit() {
    if (kind === 'place') strum(frets)
    const updated = [...answers, kind === 'place' ? sameChord(frets, chord.frets) : picked === chord.name]
    setAnswers(updated)
    if (updated.length === questions.length) onScore(updated.filter(Boolean).length)
  }
  function next() {
    setIndex(index + 1)
    setPicked(undefined)
    setFrets(OPEN)
  }

  return (
    <section aria-label={name} className="stage p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg font-semibold text-accent">Question {index + 1} of {questions.length}</p>
        <p className="text-stage-muted tabular-nums">{score} right</p>
      </div>
      <div className="grid items-center gap-6 md:grid-cols-[17rem_minmax(0,1fr)]">
        {kind === 'place' ? <NeckPicker frets={frets} onFrets={setFrets} answer={checked ? chord.frets : undefined} />
          : kind === 'name' || checked ? <ChordDiagram {...chord} label={checked ? chord.label : 'Which chord is this?'} leftHanded={leftHanded} plucked={[]} onPluck={() => {}} />
          : <button className="button button-primary mx-auto size-48 flex-col gap-3 rounded-full text-lg" onClick={() => strum(chord.frets)}><Icon name="sound" className="size-14" />Hear the chord</button>}
        <div>
          <h4 className="mb-4 text-3xl font-bold">{kind === 'place' ? `Show me ${chord.label}` : kind === 'ear' ? 'Which chord did you hear?' : 'Which chord is this?'}</h4>
          {kind === 'place' ? <p className="text-lg text-stage-muted">Press one place on each string. The top row is an open string.</p> : (
            <div role="group" aria-label="Answers" className="flex flex-wrap gap-2">
              {options.map((o) => (
                <button
                  key={o.name} disabled={checked} aria-pressed={picked === o.name} onClick={() => setPicked(o.name)}
                  className="button h-14 min-w-24 px-5 text-xl font-bold disabled:opacity-100"
                  style={checked && (o === chord || o.name === picked) ? { background: MARKS[o === chord ? 'good' : 'bad'], color: 'var(--color-ink)' } : undefined}
                >{o.label}</button>
              ))}
            </div>
          )}
          <div aria-live="polite" className="mt-6 flex flex-wrap items-center gap-4">
            {checked ? (
              <>
                <p className="text-lg">{right ? `Yes, that is ${chord.label}.` : kind === 'place' ? `${chord.label} is ${chord.frets.map((f, s) => `${STRINGS[s]} ${f || 'open'}`).join(', ')}.` : `This one is ${chord.label}.`}</p>
                <button className="button button-primary h-12 px-6 text-base" onClick={next}>{index + 1 === questions.length ? 'See my score' : 'Next question'}</button>
              </>
            ) : <button className="button button-primary h-12 px-8 text-base" disabled={kind !== 'place' && !picked} onClick={submit}>Submit</button>}
          </div>
        </div>
      </div>
      <button className="button mt-6 gap-1.5" onClick={onLeave}><Icon name="back" className="size-5" />Leave the quiz</button>
    </section>
  )
}
