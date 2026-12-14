import { useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import { ArrowLeft, ArrowRight, Clock3, Fingerprint, ShieldAlert, Volume2, VolumeX, Zap } from 'lucide-react'
import useQuizSound from './useQuizSound.js'
import { supabase } from '../lib/supabase.js'
import QuizLeaderboard from './QuizLeaderboard.jsx'
import './StudentQuiz.css'

const tokenKey = 'doomsday-quiz-session'
const missions = ['THE BLACKOUT BREACH', 'THE AI CONTROL FAILURE', 'THE COLLAPSING GRID', 'THE FINAL OVERRIDE']

async function resumeQuiz([, token]) {
  const { data, error } = await supabase.rpc('dd_answer_quiz', { p_token: token, p_index: -1, p_choice: null })
  if (error || data?.error) throw new Error('Unable to resume this quiz session.')
  return data
}

export default function StudentQuiz({ onBack, onCompleted }) {
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [token, setToken] = useState(() => window.sessionStorage.getItem(tokenKey))
  const [selection, setSelection] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [now, setNow] = useState(Date.now())
  const pending = useRef(false)
  const completedNotified = useRef(false)
  const sound = useQuizSound()
  const warnedQuestion = useRef(null)
  const { data: quiz, error: loadError, mutate } = useSWR(token && supabase ? ['live-quiz', token] : null, resumeQuiz, { revalidateOnFocus: false, shouldRetryOnError: false })
  const seconds = quiz?.deadline ? Math.max(0, Math.ceil((new Date(quiz.deadline).getTime() - now) / 1000)) : 0

  useEffect(() => {
    if (!quiz?.completed || completedNotified.current) return
    completedNotified.current = true
    onCompleted?.()
  }, [quiz?.completed, onCompleted])

  const start = async event => {
    event.preventDefault()
    if (!supabase) return setMessage('The quiz service is unavailable. Please try again later.')
    if (!name.trim()) return setMessage('Please enter a display name.')
    setBusy(true); setMessage('')
    const { data, error } = await supabase.rpc('dd_start_named_quiz', { p_code: code.trim(), p_name: name.trim() })
    setBusy(false)
    if (error || !data) return setMessage('Could not start the quiz. Please check your connection and try again.')
    if (data.error) return setMessage(data.error === 'no_questions' ? 'The question bank is not ready yet. Please contact your administrator.' : data.error === 'invalid_name' ? 'Please enter a valid display name.' : data.error === 'rate_limited' ? 'Too many attempts. Please try again later.' : 'This code is invalid, expired, revoked, or already used.')
    window.sessionStorage.setItem(tokenKey, data.token)
    setToken(data.token)
  }

  const answer = async choice => {
    if (pending.current || !quiz || quiz.completed) return
    pending.current = true; setBusy(true); setMessage('')
    const { data, error } = await supabase.rpc('dd_answer_quiz', { p_token: token, p_index: quiz.index, p_choice: choice })
    if (error || !data || data.error) {
      if (data?.error !== 'not_expired') setMessage('Could not submit your answer. Please check your connection and try again.')
    } else {
      sound.play(data.completed ? 'complete' : choice === null ? 'warning' : 'submit')
      await mutate(data, { revalidate: false })
      setSelection(null)
      setNow(Date.now())
    }
    pending.current = false; setBusy(false)
  }

  useEffect(() => {
    if (!quiz || quiz.completed) return
    const timer = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= new Date(quiz.deadline).getTime()) answer(null)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [quiz, token])

  useEffect(() => {
    if (quiz && !quiz.completed && seconds > 0 && seconds <= 10 && warnedQuestion.current !== quiz.index) {
      warnedQuestion.current = quiz.index
      sound.play('warning')
    }
  }, [seconds, quiz, sound.enabled])

  const leave = () => {
    if (quiz && !quiz.completed && !window.confirm('Exit this quiz? You can resume in this browser tab, but the timer will keep running.')) return
    onBack()
  }
  const clear = () => { window.sessionStorage.removeItem(tokenKey); setToken(null); setMessage(''); setSelection(null) }

  return <main className="portal-page practice-page"><div className="portal-background" /><div className="portal-header"><div className="brand"><span className="brand-mark"><Zap size={19} fill="currentColor" /></span><span><b>DOOMSDAY</b><small>THE LAST 24 HOURS</small></span></div><div className="quiz-header-actions"><button type="button" className="quiz-sound-toggle" onClick={sound.toggle} aria-pressed={sound.enabled}>{sound.enabled ? <Volume2 size={16} /> : <VolumeX size={16} />} SOUND {sound.enabled ? 'ON' : 'OFF'}</button><button className="back-button" onClick={leave}><ArrowLeft size={16} /> BACK TO BASE</button></div></div>
    {!token ? <section className="portal-card"><div className="portal-top"><div className="portal-icon"><Fingerprint size={28} /></div><span>ACCESS VERIFICATION</span></div><div className="section-label"><span /> AGENT ACCESS <em>/ SECURE CHANNEL</em></div><h1>ANSWER THE CALL<span>.</span></h1><p>Enter the code provided by your administrator to begin your mission.</p><form className="student-code-form" onSubmit={start}><label htmlFor="display-name">DISPLAY NAME</label><input id="display-name" value={name} onChange={event => setName(event.target.value)} autoComplete="nickname" required maxLength={50} placeholder="Enter your display name" /><p>Your display name and score may appear on the leaderboard. Avoid using sensitive information.</p><label htmlFor="access-code">ACCESS CODE</label><input id="access-code" value={code} onChange={event => setCode(event.target.value)} autoComplete="off" spellCheck="false" required maxLength={32} placeholder="Enter your access code" /><p>Starting the quiz uses a single-use code immediately. Keep this tab open during your attempt.</p>{message && <div className="student-error" role="alert">{message}</div>}<button className="primary-button wide" disabled={busy}>{busy ? 'VERIFYING…' : 'START QUIZ'} <ArrowRight size={18} /></button></form><div className="student-footnote"><ShieldAlert size={16} /> CONTACT YOUR ADMINISTRATOR IF YOU NEED A CODE</div></section> : <section className="practice-shell"><div className="practice-bar"><span><span className="pulse-dot" /> LIVE QUIZ</span><span>SECURE SESSION</span></div>{loadError ? <div className="practice-content"><h1>SESSION UNAVAILABLE<span>.</span></h1><p>We could not resume this quiz. Check your connection and try again.</p><div className="student-actions"><button className="primary-button" onClick={() => mutate()}>TRY AGAIN</button><button className="secondary-button" onClick={clear}>ENTER A DIFFERENT CODE</button></div></div> : !quiz ? <div className="practice-content"><p>LOADING YOUR MISSION…</p></div> : quiz.completed ? <div className="practice-content"><div className="section-label"><span /> MISSION COMPLETE <em>/ RESULTS</em></div><h1>TRANSMISSION COMPLETE<span>.</span></h1><p>Your answers have been graded and your attempt is complete.</p><div className="student-score"><strong>{quiz.score} <span>/ {quiz.total}</span></strong><p>QUESTIONS ANSWERED CORRECTLY</p></div><QuizLeaderboard token={token} /><button className="primary-button" onClick={() => { clear(); onBack() }}>RETURN TO BASE <ArrowRight size={18} /></button></div> : <div className="practice-content"><div className="question-meta"><span>MISSION 0{quiz.question.mission} / {missions[quiz.question.mission - 1]}</span><span className={seconds <= 10 ? 'quiz-timer-warning' : ''}><Clock3 size={15} /> {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span></div><div className="progress"><span style={{ width: `${((quiz.index + 1) / quiz.total) * 100}%` }} /></div><div className="student-question quiz-question-entrance" key={quiz.index}><div className="section-label"><span /> QUESTION {quiz.index + 1} OF {quiz.total} <em>/ {quiz.question.category}</em></div><h2>{quiz.question.question}</h2><fieldset className="student-options"><legend className="student-sr-only">Choose one answer</legend>{quiz.question.options.map((option, index) => <label className={selection === index ? 'selected' : ''} key={index}><input type="radio" name="answer" checked={selection === index} onChange={() => { setSelection(index); sound.play('select') }} /><span className="student-option-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span></label>)}</fieldset>{message && <div className="student-error" role="alert">{message}</div>}<button className="primary-button" disabled={selection === null || busy || seconds === 0} onClick={() => answer(selection)}>{busy ? 'SUBMITTING…' : 'SUBMIT ANSWER'} <ArrowRight size={18} /></button>{seconds === 0 && <p role="status">Time is up. Submitting your response…</p>}</div></div>}</section>}
    <div className="portal-bottom">TTT RESPONSE NETWORK <span>//</span> SECURE TRANSMISSION</div></main>
}
