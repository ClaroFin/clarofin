import Kiro from '../kiro/Kiro.jsx'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BadgePercent, BookOpen, Check, CircleCheck,
  CreditCard, GraduationCap, HandCoins, Lightbulb, RotateCcw, ShieldCheck, Target,
} from 'lucide-react'
import { CatExample, CardExample, DebtExample } from './Examples.jsx'
import { lessons, lessonFromHash, nextPending } from './lessons.js'
import './aprende.css'

const examples = [CatExample, CardExample, DebtExample]
const icons = [BadgePercent, CreditCard, HandCoins]
const total = lessons.reduce((n, lesson) => n + lesson.questions.length, 0)
const currentTopic = () => lessonFromHash(window.location.hash)
function watchRoute(update) {
  window.addEventListener('hashchange', update)
  window.addEventListener('popstate', update)
  return () => {
    window.removeEventListener('hashchange', update)
    window.removeEventListener('popstate', update)
  }
}

// El botón abre una sola entrada en el historial para que Atrás cierre la sección.
function visit(index) {
  const url = '#aprende/' + lessons[index].id
  if (currentTopic() === -1) window.history.pushState({ claroFinLesson: true }, '', url)
  else window.history.replaceState(window.history.state, '', url)
  window.dispatchEvent(new Event('hashchange'))
}

function leave() {
  if (window.history.state?.claroFinLesson) window.history.back()
  else {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    window.dispatchEvent(new Event('hashchange'))
  }
}

function Practice({ lesson, count, onPass, onNext, onReset, nextIndex }) {
  const [selection, setSelection] = useState(null)
  const [advanced, setAdvanced] = useState(false)
  const promptRef = useRef(null)
  const feedbackRef = useRef(null)
  const showAnswer = selection !== null && selection.correct
  const step = showAnswer ? count - 1 : count
  const question = lesson.questions[step]
  const finished = count === lesson.questions.length
  const done = finished && nextIndex === -1

  useEffect(() => {
    if (selection) feedbackRef.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    else if (advanced) promptRef.current?.focus({ preventScroll: false })
  }, [selection, advanced])

  function select(index) {
    if (showAnswer) return
    const correct = question.answer === index
    setSelection({ index, correct })
    if (correct) onPass()
  }

  return (
    <aside className="lf-box lf-practice" aria-label="Ejercicios">
      <div className="lf-practice-label">
        <span><Target size={18} aria-hidden="true" /> Ponlo a prueba</span>
        <span>{finished ? '2 de 2' : (step + 1) + ' de 2'}</span>
      </div>
      {question && (
        <>
          <h2 ref={promptRef} tabIndex={-1} id="lf-question">{question.prompt}</h2>
          <div className="lf-answers" role="group" aria-labelledby="lf-question">
            {question.options.map((option, i) => {
              const chosen = selection?.index === i
              return (
                <button type="button" key={option} className={chosen ? selection.correct ? 'lf-right' : 'lf-wrong' : ''}
                  aria-pressed={chosen} aria-disabled={showAnswer} onClick={() => select(i)}>
                  <span aria-hidden="true">{chosen && selection.correct ? <Check size={17} /> : 'ABC'[i]}</span>
                  {option}
                </button>
              )
            })}
          </div>
          <div role="status" aria-live="polite" ref={feedbackRef} className="lf-explain">
            {selection && (
              <div className={'anim-pop ' + (showAnswer ? 'lf-success' : 'lf-hint')} key={selection.index}>
                {showAnswer ? <CircleCheck size={19} aria-hidden="true" /> : <Lightbulb size={19} aria-hidden="true" />}
                <p><b>{showAnswer ? '¡Correcto!' : 'Intenta de nuevo'}</b>{showAnswer ? question.why : question.hint}</p>
              </div>
            )}
          </div>
          {!selection && <p className="lf-help">Elige una respuesta para ver la explicación.</p>}
          {showAnswer && !finished && (
            <button type="button" className="lf-next" onClick={() => { setSelection(null); setAdvanced(true) }}>
              Siguiente pregunta <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </>
      )}
      {finished && (
        <div className="lf-finish anim-fade-up" role="status">
          <GraduationCap size={34} aria-hidden="true" />
          <h2>{done ? '¡Completaste los 3 temas!' : '¡Tema completado!'}</h2>
          <p>{done ? 'Resolviste los seis ejercicios. Puedes volver a ver los ejemplos cuando quieras.' : 'Resolviste las dos preguntas de este tema.'}</p>
          {done
            ? <button type="button" className="lf-next" onClick={leave}>Volver a ClaroFin <ArrowRight size={18} aria-hidden="true" /></button>
            : <button type="button" className="lf-next" onClick={onNext}>Siguiente tema · {lessons[nextIndex].label} <ArrowRight size={18} aria-hidden="true" /></button>}
          <button className="lf-reset" type="button" onClick={onReset}><RotateCcw size={16} aria-hidden="true" /> Repetir este tema</button>
        </div>
      )}
    </aside>
  )
}

export default function Aprende() {
  const active = useSyncExternalStore(watchRoute, currentTopic)
  const [progress, setProgress] = useState(() => lessons.map(() => 0))
  const [version, setVersion] = useState(0)
  const dialog = useRef(null)
  const heading = useRef(null)
  const opener = useRef(null)
  const lastTopic = useRef(0)
  const lesson = lessons[active]
  const Example = examples[active]
  const answered = progress.reduce((n, count) => n + count, 0)
  const nextIndex = nextPending(progress, active)

  useEffect(() => {
    const surface = dialog.current
    if (lesson) {
      lastTopic.current = active
      if (!surface.open) surface.showModal()
      surface.scrollTop = 0
      heading.current?.focus({ preventScroll: true })
    } else if (surface.open) {
      surface.close()
      opener.current?.focus({ preventScroll: true })
    }
  }, [active, lesson])

  function record(repeat = false) {
    setProgress(previous => previous.map((count, index) =>
      index === active ? (repeat ? 0 : Math.min(count + 1, lesson.questions.length)) : count))
    if (repeat) {
      setVersion(v => v + 1)
      heading.current?.focus()
    }
  }

  return (
    <>
      <button ref={opener} type="button" className="lf-open" aria-haspopup="dialog" onClick={() => visit(lastTopic.current)}>
        <BookOpen size={19} aria-hidden="true" /> Aprende
      </button>
      {createPortal(
        <dialog ref={dialog} className="lf-page" aria-label="Aprende con ClaroFin" data-topic={lesson?.id}
          onCancel={event => { event.preventDefault(); leave() }}>
          {lesson && (
            <>
              <header className="lf-bar">
                <div className="lf-wrap">
                  <div className="lf-brand"><span><ShieldCheck size={23} aria-hidden="true" /></span><b>Claro<span>Fin</span></b></div>
                  <button type="button" onClick={leave}><ArrowLeft size={17} aria-hidden="true" />Volver<span> a ClaroFin</span></button>
                </div>
              </header>
              <div className="lf-wrap lf-content">
                <div className="lf-intro">
                  <p><BookOpen size={17} aria-hidden="true" /> Educación financiera</p>
                  <div className="lf-progress" aria-label="Avance en esta sesión">
                    <span aria-live="polite">{answered} de {total} ejercicios</span>
                    <span className="lf-dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i < answered ? 'lf-filled' : ''} />)}</span>
                  </div>
                </div>
                <nav className="lf-topics" aria-label="Temas">
                  {lessons.map((item, i) => {
                    const Icon = icons[i]
                    const complete = progress[i] === item.questions.length
                    return <button type="button" key={item.id} data-topic={item.id} aria-current={i === active ? 'page' : undefined}
                      onClick={() => { if (i !== active) visit(i) }}>
                      <span><Icon size={21} aria-hidden="true" /></span>
                      {item.label}
                      {complete && <CircleCheck className="lf-complete" size={18} aria-label="Completado" />}
                    </button>
                  })}
                </nav>
                <div key={active} className="anim-screen">
                  <div className="lf-introduction">
                    <h1 tabIndex={-1} ref={heading}>{lesson.title}</h1>
                    <p>{lesson.intro}</p>
                  </div>
                  <Kiro screen="learn" />
                  <div className="lf-grid">
                    <section className="lf-box lf-sample" aria-label="Ejemplo interactivo">
                      <Example />
                    </section>
                    <Practice key={version} lesson={lesson} count={progress[active]} nextIndex={nextIndex}
                      onNext={() => visit(nextIndex)} onPass={() => record()} onReset={() => record(true)} />
                  </div>
                  <footer className="lf-sources">
                    <div><b>Fuentes</b>{lesson.sources.map(([name, url]) =>
                      <a key={url} href={url} target="_blank" rel="noopener noreferrer">{name}<ArrowUpRight size={15} aria-hidden="true" /></a>
                    )}</div>
                    <p>Ejemplos ficticios en pesos mexicanos. Consulta tu contrato y tu estado de cuenta. Tu avance se reinicia al recargar o cerrar la página.</p>
                  </footer>
                </div>
              </div>
            </>
          )}
        </dialog>, document.body)}
    </>
  )
}
