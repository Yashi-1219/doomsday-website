import { useEffect, useState } from 'react'
import AdminDashboard from './components/AdminDashboard.jsx'
import StudentQuiz from './components/StudentQuiz.jsx'
import useQuizSound from './components/useQuizSound.js'
import IntroSoundtrack from './components/IntroSoundtrack.jsx'
import { isInvitationFlow } from './lib/supabase.js'
import { Activity, ArrowDown, ArrowLeft, ArrowRight, Check, ChevronRight, CircleAlert, Clock3, Code2, Cpu, Crosshair, Globe2, LockKeyhole, Radio, ShieldAlert, Signal, Terminal, Volume2, VolumeX, WifiOff, Zap } from 'lucide-react'

const missions = [
  { id: '01', title: 'THE BLACKOUT BREACH', text: 'The central network has collapsed. Restore emergency communications.', icon: WifiOff, tag: 'NETWORK SYSTEMS' },
  { id: '02', title: 'THE AI CONTROL FAILURE', text: 'The prediction system is compromised. Bring intelligence back online.', icon: Cpu, tag: 'ARTIFICIAL INTELLIGENCE' },
  { id: '03', title: 'THE COLLAPSING GRID', text: 'Districts are going dark. Stabilize the grid before it is too late.', icon: Activity, tag: 'SYSTEM ALGORITHMS' },
  { id: '04', title: 'THE FINAL OVERRIDE', text: 'The control center has fallen. One final chance to restore the system.', icon: Crosshair, tag: 'FINAL PROTOCOL' },
]

const questions = [
  { mission: 'THE BLACKOUT BREACH', category: 'NETWORKING', question: 'Which protocol translates a domain name into an IP address?', options: ['HTTP', 'DNS', 'FTP', 'SSH'], answer: 1, visual: 'Resolving network address…' },
  { mission: 'THE AI CONTROL FAILURE', category: 'ARTIFICIAL INTELLIGENCE', question: 'What is overfitting in a machine learning model?', options: ['Performing well on new data', 'Learning training data too closely', 'Using too little memory', 'Encrypting the dataset'], answer: 1, visual: 'Analyzing prediction signal…' },
  { mission: 'THE COLLAPSING GRID', category: 'ALGORITHMS', question: 'Which data structure follows a first-in, first-out order?', options: ['Stack', 'Tree', 'Queue', 'Graph'], answer: 2, visual: 'Reordering grid processes…' },
  { mission: 'THE FINAL OVERRIDE', category: 'CYBERSECURITY', question: 'Which practice adds another layer of protection to an account?', options: ['Reusing passwords', 'Multi-factor authentication', 'Disabling updates', 'Sharing credentials'], answer: 1, visual: 'Verifying security protocol…' },
]

function Brand() {
  return <a className="brand" href="#top" aria-label="Doomsday home"><span className="brand-mark"><Zap size={19} fill="currentColor" /></span><span><b>DOOMSDAY</b><small>THE LAST 24 HOURS</small></span></a>
}

function Header({ onAdmin, onEnter }) {
  return <><header className="header"><div className="header-inner"><Brand /><nav aria-label="Main navigation"><a href="#mission">THE MISSION</a><a href="#protocol">THE PROTOCOL</a><a href="#missions">MISSIONS</a></nav><div className="header-actions"><button className="admin-link" onClick={onAdmin}><LockKeyhole size={14} /> ADMIN PORTAL</button><button className="header-cta" onClick={onEnter}>ENTER DOOMSDAY <ArrowRight size={15} /></button></div></div></header></>
}

function StatusStrip() {
  return <div className="status-strip"><div className="status-inner"><div className="status-title"><span className="pulse-dot" /> LIVE SYSTEM STATUS <span className="status-divider">//</span></div><div><span>GLOBAL NETWORK</span><b>CRITICAL</b></div><div><span>AI CONTROL SYSTEM</span><b>COMPROMISED</b></div><div><span>EMERGENCY COMMS</span><b>UNSTABLE</b></div><div className="strip-code">SYS.ERR / 024</div></div></div>
}

function Landing({ onEnter, onAdmin, onPractice }) {
  return <><Header onAdmin={onAdmin} onEnter={onEnter} /><main id="top"><section className="hero" id="mission"><div className="hero-image" /><div className="scanlines" /><div className="hero-content"><div className="eyebrow"><span className="pulse-dot" /> A THINK TECH THRIVE EVENT <i /> SYSTEM ALERT: LEVEL 05</div><div className="hero-kicker">THE WORLD IS RUNNING OUT OF TIME.</div><h1>DOOMS<span>DAY</span><span className="title-period">.</span></h1><div className="hero-subtitle"><span /> THE LAST 24 HOURS <span /></div><p className="hero-copy">The system is failing. The clock is ticking.<br />Only the sharpest minds can bring the world back online.</p><div className="tagline">THINK FAST. <span>DEBUG SMART.</span> SAVE THE SYSTEM.</div><div className="hero-buttons"><button className="primary-button" onClick={onEnter}><span>ENTER DOOMSDAY</span><ArrowRight size={19} /></button><button className="secondary-button" onClick={onPractice}><span className="play-icon">▶</span> TRY THE SIMULATION</button></div><div className="hero-footnote"><ShieldAlert size={14} /> LIVE EVENT ACCESS REQUIRES AN ADMIN-GENERATED CODE</div></div><div className="hero-side left">TTT / EMERGENCY RESPONSE NETWORK</div><div className="hero-side right">TRANSMISSION 001 — PRIORITY: CRITICAL</div><a className="scroll-cue" href="#protocol"><span>SCROLL TO EXPLORE</span><ArrowDown size={14} /></a></section><StatusStrip /><section className="intro section-wrap" id="protocol"><div className="section-heading"><div className="section-label"><span /> INCOMING TRANSMISSION <em> / 001</em></div><h2>THIS IS NOT A DRILL<span>.</span></h2><p>Four critical systems have failed. The world needs a response team. Are you ready to answer the call?</p></div><div className="briefing"><div className="brief-icon"><Radio size={24} /></div><div><div className="brief-title">YOUR MISSION, SHOULD YOU ACCEPT IT</div><p>The world’s digital infrastructure is collapsing. Navigate four technical missions, solve the challenges, and restore the systems before the final shutdown.</p></div><a href="#missions" aria-label="Explore the missions"><ArrowRight size={20} /></a></div><div className="metrics"><div><strong>04</strong><span>CRITICAL MISSIONS</span></div><div><strong>20</strong><span>TECHNICAL QUESTIONS</span></div><div><strong>01</strong><span>CHANCE TO RESPOND</span></div><div><strong>∞</strong><span>REASONS TO THINK FAST</span></div></div></section><section className="missions-section" id="missions"><div className="section-wrap"><div className="missions-top"><div><div className="section-label"><span /> THE RESPONSE PLAN <em> / 002</em></div><h2>FOUR SYSTEMS<span>.</span> ONE MISSION<span>.</span></h2><p>Follow the signal. Complete the challenges. Bring the world back online.</p></div><span className="mission-meta">MISSION BRIEFING / 04 FILES</span></div><div className="mission-grid">{missions.map(({ id, title, text, icon: Icon, tag }) => <article className="mission-card" key={id}><div className="mission-card-top"><div className="mission-icon"><Icon size={24} /></div><span>MISSION / {id}</span></div><div className="mission-number">{id}</div><div className="mission-tag">{tag}</div><h3>{title}</h3><p>{text}</p><div className="card-bottom"><span>STATUS: <b>OFFLINE</b></span><ArrowRight size={17} /></div></article>)}</div><div className="bottom-cta"><div><div className="section-label"><span /> AWAITING YOUR RESPONSE</div><h2>THE WORLD IS COUNTING ON YOU<span>.</span></h2></div><button className="primary-button" onClick={onEnter}>ENTER DOOMSDAY <ArrowRight size={19} /></button></div></div></section></main><footer><Brand /><span>THINK TECH THRIVE © DOOMSDAY</span><span>END OF TRANSMISSION <span className="cyan">//</span> STAY ALERT</span></footer></>
}

function Practice({ onBack }) {
  const sound = useQuizSound()
  const [stage, setStage] = useState('briefing')
  const [index, setIndex] = useState(0)
  const [selection, setSelection] = useState(null)
  const [seconds, setSeconds] = useState(30)
  const [score, setScore] = useState(0)
  const [warning, setWarning] = useState(false)
  const question = questions[index]
  const advance = (choice) => {
    sound.play(index === questions.length - 1 ? 'complete' : choice === null ? 'warning' : 'submit')
    if (choice === question.answer) setScore(value => value + 1)
    if (index === questions.length - 1) setStage('result')
    else { setIndex(value => value + 1); setSeconds(30); setSelection(null) }
  }
  useEffect(() => {
    if (stage !== 'question') return
    const timer = window.setInterval(() => setSeconds(value => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [stage, index])
  useEffect(() => { if (stage === 'question' && seconds === 0) advance(null) }, [seconds, stage])
  useEffect(() => { if (stage === 'question' && seconds === 10) sound.play('warning') }, [seconds, stage])
  useEffect(() => {
    if (stage !== 'question') return
    const onVisibility = () => { if (document.hidden) setWarning(true) }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [stage])
  return <main className="portal-page practice-page"><div className="portal-background" /><div className="portal-header"><Brand /><div className="quiz-header-actions"><button type="button" className="quiz-sound-toggle" onClick={sound.toggle} aria-pressed={sound.enabled}>{sound.enabled ? <Volume2 size={16} /> : <VolumeX size={16} />} SOUND {sound.enabled ? 'ON' : 'OFF'}</button><button className="back-button" onClick={onBack}><ArrowLeft size={16} /> EXIT SIMULATION</button></div></div><div className="practice-shell"><div className="practice-bar"><span><span className="pulse-dot" /> PRACTICE MODE</span><span>NOT A LIVE COMPETITION</span></div>{stage === 'briefing' ? <div className="practice-content"><div className="section-label"><span /> MISSION BRIEFING <em>/ SIMULATION</em></div><h1>THE SYSTEM NEEDS YOU<span>.</span></h1><p>The world’s digital infrastructure is collapsing. Four critical systems have failed. Your mission is to restore them before the final shutdown.</p><div className="practice-stats"><div><strong>04</strong><span>SAMPLE QUESTIONS</span></div><div><strong>30s</strong><span>PER QUESTION</span></div><div><strong>01</strong><span>RESPONSE AGENT</span></div></div><div className="notice"><CircleAlert size={19} /><div><b>SIMULATION ONLY</b><p>This short practice run is stored in your current page only. Scores and timers are not secured or saved, and refreshing resets the run.</p></div></div><button className="primary-button" onClick={() => setStage('question')}>START SIMULATION <ArrowRight size={18} /></button></div> : stage === 'question' ? <div className="practice-content"><div className="question-meta"><span>MISSION 0{index + 1} / {question.mission}</span><span className={seconds <= 10 ? 'quiz-timer-warning' : ''}><Clock3 size={15} /> 00:{String(seconds).padStart(2, '0')}</span></div><div className="progress"><span style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div>{warning && <div className="warning"><CircleAlert size={16} /> You left the simulation screen. In the live event, activity may be reviewed. <button onClick={() => setWarning(false)}>DISMISS</button></div>}<div className="question-layout quiz-question-entrance" key={index}><div><div className="section-label"><span /> QUESTION 0{index + 1} <em>/ {question.category}</em></div><h2>{question.question}</h2><fieldset className="options"><legend className="sr-only">Select an answer</legend>{question.options.map((option, i) => <label className={selection === i ? 'option selected' : 'option'} key={option}><input type="radio" name="answer" checked={selection === i} onChange={() => { setSelection(i); sound.play('select') }} /><span>{String.fromCharCode(65 + i)}</span>{option}<i>{selection === i && <Check size={15} />}</i></label>)}</fieldset><button className="primary-button" disabled={selection === null} onClick={() => advance(selection)}>SUBMIT ANSWER <ArrowRight size={18} /></button></div><div className="terminal"><div className="terminal-header"><Terminal size={16} /> SYSTEM DIAGNOSTICS <span>● ● ●</span></div><div className="terminal-body"><span>{'>'} INITIALIZING PROTOCOL</span><span>{'>'} {question.visual.toUpperCase()}</span><span>{'>'} CONNECTION: <b>UNSTABLE</b></span><div className="signal-art"><Signal size={54} /></div><span className="terminal-cursor">_</span></div></div></div></div> : <div className="practice-content result"><div className="portal-icon"><Check size={28} /></div><div className="section-label"><span /> SIMULATION COMPLETE</div><h1>TRANSMISSION RECEIVED<span>.</span></h1><p>You completed the practice run. Your result is for practice only and is not part of the live leaderboard.</p><div className="result-score">{score}<span> / {questions.length}</span></div><div className="hero-buttons"><button className="primary-button" onClick={() => { setIndex(0); setSeconds(30); setSelection(null); setScore(0); setWarning(false); setStage('briefing') }}>RESTART SIMULATION <ArrowRight size={18} /></button><button className="secondary-button" onClick={onBack}>RETURN TO BASE</button></div></div>}</div><div className="portal-bottom">TTT RESPONSE NETWORK <span>//</span> PRACTICE CHANNEL</div></main>
}

export default function App() {
  const [view, setView] = useState(() => isInvitationFlow() ? 'admin' : 'home')
  const [quizCompleted, setQuizCompleted] = useState(false)
  const changeView = (next) => {
    if (next === 'home') setQuizCompleted(false)
    setView(next)
    window.scrollTo(0, 0)
  }
  return <>{view !== 'admin' && !quizCompleted && <IntroSoundtrack />}{view === 'home' ? <Landing onEnter={() => changeView('student')} onAdmin={() => changeView('admin')} onPractice={() => changeView('practice')} /> : view === 'practice' ? <Practice onBack={() => changeView('home')} /> : view === 'admin' ? <AdminDashboard onBack={() => changeView('home')} /> : <StudentQuiz onBack={() => changeView('home')} onCompleted={() => setQuizCompleted(true)} />}</>
}
