import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleHelp, LockKeyhole, RotateCcw, X } from 'lucide-react'
import { questions, choices, evaluateSigning } from '../utils/signing.js'

const signals = {
  red: ['Rojo', 'Haz una pausa', 'bg-red-50 text-red-800 border-red-200', 'bg-red-500'],
  yellow: ['Amarillo', 'Aclara tus dudas', 'bg-amber-50 text-amber-900 border-amber-200', 'bg-amber-400'],
  green: ['Verde', 'Cinco puntos revisados', 'bg-emerald-50 text-emerald-800 border-emerald-200', 'bg-emerald-500'],
}
const icons = [Check, X, CircleHelp]
const total = questions.length
const panel = 'min-w-0 rounded-3xl border border-line bg-white p-5 shadow-[var(--shadow-card)] sm:p-7'

function Guide({ children }) {
  return <aside className="order-first md:order-last flex items-center gap-3 rounded-3xl border border-teal/25 bg-gradient-to-br from-white to-teal-50 p-4 md:p-6">
    <div>
      <h2 className="mb-1 font-extrabold text-teal-ink">Pista para tu revisión</h2>
      <p className="text-sm leading-relaxed text-muted md:text-base">{children}</p>
    </div>
  </aside>
}

export default function SigningChecklist() {
  const [answers, setAnswers] = useState([])
  const [step, setStep] = useState(0)
  const heading = useRef(null)
  const result = evaluateSigning(answers)
  const item = questions[step]
  const selected = answers[step]
  const move = index => {
    setStep(index)
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: 'start' })
    })
  }
  const reset = () => { setAnswers([]); move(0) }
  const signal = result && signals[result.level]
  return <div className="mx-auto max-w-4xl pb-20 md:pb-0">
    <p className="mb-2 flex items-center gap-2 text-sm font-bold text-teal-ink"><LockKeyhole size={16}/> Solo en tu dispositivo</p>
    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Semáforo <span className="text-teal-ink">Antes de Firmar</span></h1>
    <p className="mt-2 mb-6 text-muted">Revisa una oferta de crédito con cinco preguntas. No necesitas subir documentos ni escribir cifras.</p>
    <div key={step} className="anim-screen grid items-start gap-4 md:grid-cols-[1fr_290px] md:gap-6">
      {item ? <>
        <section className={panel}>
          <div className="flex justify-between gap-2 text-sm font-bold text-teal-ink"><span>{item.topic}</span><span>{step + 1} de {total}</span></div>
          <div className="my-4 flex gap-2" aria-hidden="true">{questions.map((q,i) =>
            <span key={q.topic} className={'h-2 flex-1 rounded-full ' + (i === step ? 'bg-brand' : answers[i] ? 'bg-teal-ink' : 'bg-slate-200')} />)}</div>
          <h2 ref={heading} tabIndex={-1} id="sign-question" className="mb-5 scroll-mt-64 text-xl font-bold tracking-tight outline-none sm:text-2xl">{item.title}</h2>
          <div role="group" aria-labelledby="sign-question" className="grid gap-2.5">
            {choices.map((choice,i) => {
              const Icon = icons[i]
              const on = selected === choice
              return <button type="button" key={choice} aria-pressed={on} onClick={() => {
                const next = answers.slice()
                next[step] = choice
                setAnswers(next)
              }} className={'flex min-h-14 items-center gap-3 rounded-2xl border px-4 py-3 font-semibold transition hover:border-teal-ink ' +
                (on ? 'border-teal-ink bg-teal-50 text-teal-ink ring-1 ring-teal-ink' : 'border-slate-300')}>
                <Icon aria-hidden="true" size={20}/>{choice}
                <span aria-hidden="true" className={'ml-auto h-5 w-5 rounded-full ' + (on ? 'border-[6px] border-teal-ink' : 'border border-slate-400')} />
              </button>
            })}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {step > 0 && <button type="button" onClick={() => move(step - 1)} className="flex min-h-12 items-center gap-1 pr-2 font-semibold"><ArrowLeft size={17}/>Atrás</button>}
            <button type="button" disabled={!selected} onClick={() => move(result ? total : step + 1)}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-teal-ink px-3 py-3 font-bold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600">
              {step === total - 1 || result ? 'Ver resultado' : 'Siguiente'}<ArrowRight size={18}/>
            </button>
          </div>
        </section>
        <Guide>{item.tip}</Guide>
      </> : result && <>
        <section className={panel}>
          <div className={'flex items-center gap-4 rounded-2xl border p-4 ' + signal[2]}>
            <div aria-hidden="true" className="grid shrink-0 gap-1 rounded-full bg-slate-900 p-2">
              {Object.entries(signals).map(([key,s]) => <span key={key} className={'h-4 w-4 rounded-full ' + (key === result.level ? s[3] : 'bg-slate-600')}/>)}
            </div>
            <h2 tabIndex={-1} ref={heading} className="scroll-mt-64 text-xl font-extrabold outline-none"><span className="block text-sm uppercase tracking-wide">{signal[0]}</span>{signal[1]}</h2>
          </div>
          <p className="mt-4 text-sm text-muted">Este resultado refleja tus respuestas. No certifica el contrato ni recomienda firmar.</p>
          {result.pending.length > 0 && <h3 className="mt-5 text-lg font-bold">Qué conviene aclarar</h3>}
          {result.pending.slice().sort((a,b) => Number(!!b.critical && b.answer === 'No') - Number(!!a.critical && a.answer === 'No')).map(q =>
            <div key={q.topic} className="my-3 rounded-xl bg-slate-50 p-4 text-sm">
              <h4 className="font-bold">{q.topic} · {q.answer}</h4><p className="my-2">{q.action}</p><p className="font-semibold text-teal-ink">{q.ask}</p>
            </div>)}
          <h3 className="mt-5 font-bold">Revisa o cambia tus respuestas</h3>
          {questions.map((q,i) => <button type="button" key={q.topic} onClick={() => move(i)} className="flex min-h-12 w-full items-center justify-between gap-2 border-b border-line py-2 text-left text-sm hover:bg-slate-50">
            {q.topic}<span className="flex items-center gap-1 text-right font-bold text-teal-ink">{answers[i]}<ArrowRight size={15} className="shrink-0"/></span></button>)}
          <button type="button" className="btn btn-secondary mt-5 w-full" onClick={reset}><RotateCcw size={18}/>Empezar de nuevo</button>
        </section>
        <Guide>{result.level === 'green' ? 'Antes de decidir, compara la versión final con lo que te ofrecieron y conserva una copia.' : 'Usa las preguntas de tu resultado para pedir aclaraciones por escrito. Puedes volver y actualizar tus respuestas.'}</Guide>
      </>}
    </div>
    <details className="my-5 text-sm leading-relaxed text-muted"><summary className="cursor-pointer py-2 font-bold">¿Cómo funciona el semáforo?</summary>
      <p>Rojo si respondes “No” en contrato completo, presupuesto o decisión libre. Amarillo si hay otras dudas o negativas sin una señal roja. Verde solo con cinco “Sí”. Es una regla educativa de ClaroFin.</p>
      <p className="my-2">Las respuestas se borran al cambiar de herramienta o recargar la página.</p>
      <a className="font-semibold text-brand-700 underline" href="https://www.condusef.gob.mx/?idc=1743&idcat=1&p=contenido" target="_blank" rel="noopener noreferrer">CONDUSEF · Recomendaciones sobre crédito</a>
    </details>
  </div>
}
