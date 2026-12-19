import { useState } from 'react'
import { BadgePercent, CalendarDays, Check, CreditCard, Lightbulb, Receipt, Wallet } from 'lucide-react'
import { annualExample, allocateExtra, cycles } from './lessons.js'

const money = value => '$' + value.toLocaleString('es-MX', { maximumFractionDigits: 2 })

function Options({ name, labels, value, onChange }) {
  return (
    <div className="lf-options" role="group" aria-label={name}>
      {labels.map((label, i) => (
        <button type="button" key={label} aria-pressed={i === value} onClick={() => onChange(i)}>
          {i === value && <Check size={16} aria-hidden="true" />}{label}
        </button>
      ))}
    </div>
  )
}

function Tip({ children }) {
  return <div className="lf-tip"><Lightbulb size={20} aria-hidden="true" /><p>{children}</p></div>
}

export function CatExample() {
  const [choice, setChoice] = useState(1)
  const { amount, fee, received, payment, cat } = annualExample(choice === 1)
  return (
    <>
      <h2>La misma tasa, ¿el mismo costo?</h2>
      <p>Pides $10,000 al 15% anual y haces un solo pago al cumplir un año. Prueba qué cambia con una comisión de apertura.</p>
      <Options name="Comisión de apertura" labels={['Sin comisión', 'Con comisión']} value={choice} onChange={setChoice} />
      <div className="lf-panel lf-receipt-layout" aria-live="polite" aria-atomic="true">
        <div>
          <span className="lf-caption"><BadgePercent size={19} aria-hidden="true" /> CAT sin IVA</span>
          <strong className="lf-number" key={choice}>{cat.toFixed(2)}%</strong>
          <span className="lf-small">Tasa anual del 15%</span>
        </div>
        <div className="lf-receipt">
          <span className="lf-caption"><Receipt size={16} aria-hidden="true" /> Tu crédito</span>
          <dl>
            <div><dt>Préstamo</dt><dd>{money(amount)}</dd></div>
            <div><dt>Comisión inicial</dt><dd>{fee > 0 && '−'}{money(fee)}</dd></div>
            <div><dt>Recibes hoy</dt><dd>{money(received)}</dd></div>
            <div><dt>Pagas al año</dt><dd>{money(payment)}</dd></div>
          </dl>
        </div>
      </div>
      <p className="lf-note">{fee
        ? 'La comisión se descuenta al inicio. Recibes $400 menos, pero el pago final sigue siendo de $11,500.'
        : 'Recibes los $10,000 completos. Como no hay otros cargos, el CAT coincide con la tasa anual.'}</p>
      <details className="lf-details">
        <summary>¿De dónde sale el {cat.toFixed(2)}%?</summary>
        <p>Solo para este ejemplo de un año con un único pago final, dividimos lo pagado entre lo recibido y restamos uno.</p>
        <p className="lf-formula">({money(payment)} ÷ {money(received)} − 1) × 100 ≈ {cat.toFixed(2)}%</p>
        <p>En un crédito con varios pagos importan también sus fechas. El CAT excluye el IVA de intereses y comisiones, aunque podrías pagarlo.</p>
      </details>
      <Tip>Compara créditos del mismo monto y plazo. Pide el CAT y el total a pagar en pesos.</Tip>
    </>
  )
}

export function CardExample() {
  const [choice, setChoice] = useState(0)
  const cycle = cycles[choice]
  return (
    <>
      <h2>¿En qué corte entra tu compra?</h2>
      <p>Tu tarjeta corta el día 15. Elige cuándo se registra una compra de $900 y fíjate en la fecha límite de pago.</p>
      <Options name="Día de registro" labels={cycles.map(cycle => cycle.purchase)} value={choice} onChange={setChoice} />
      <div className="lf-panel lf-card-layout" aria-live="polite" aria-atomic="true">
        <div className="lf-card-art">
          <span className="lf-caption"><CreditCard size={19} aria-hidden="true" /> Compra</span>
          <strong className="lf-number">$900</strong>
          <span className="lf-small">Registro el {cycle.purchase}</span>
        </div>
        <dl className="lf-dates" key={choice}>
          <div><dt><CalendarDays size={16} aria-hidden="true" />Corte</dt><dd>{cycle.cut}</dd></div>
          <div><dt>Fecha límite de pago</dt><dd>{cycle.due}</dd></div>
        </dl>
      </div>
      <p className="lf-note">{cycle.after
        ? 'El corte de junio ya pasó. La compra entra en julio, así que cambia su fecha de pago.'
        : 'La compra se registró antes del corte de junio y aparece en ese estado de cuenta.'} Las fechas son ficticias. Revisa las de tu banco.</p>
      <div className="lf-card-payments">
        <p><b>Mínimo de $100.</b> En este ejemplo, pagarlo a tiempo mantiene la cuenta al corriente. Quedan $800 que pueden generar intereses.</p>
        <p><b>Pago para no generar intereses de $900.</b> Cubre la única compra del periodo si lo pagas a más tardar en la fecha límite.</p>
      </div>
      <Tip>El corte cierra un periodo de compras. La fecha límite marca hasta cuándo puedes pagar a tiempo.</Tip>
    </>
  )
}

export function DebtExample() {
  const [choice, setChoice] = useState(0)
  const [extra, setExtra] = useState(800)
  const { accounts, interest, priority } = allocateExtra(choice ? 'balance' : 'rate', extra)
  return (
    <>
      <h2>¿A cuál deuda le abonas primero?</h2>
      <p>Ya cubriste los pagos requeridos. Te quedan $3,200 en la tarjeta y $800 en un préstamo. Cambia de método para ver a dónde va el abono extra.</p>
      <Options name="Estrategia" labels={['Avalancha', 'Bola de nieve']} value={choice} onChange={setChoice} />
      <div className="lf-slider">
        <label htmlFor="lf-extra">Abono extra <b>{money(extra)}</b></label>
        <input type="range" min="0" max="800" step="100" id="lf-extra" value={extra}
          aria-valuetext={money(extra) + ' pesos'} onChange={event => setExtra(Number(event.target.value))} />
      </div>
      <div className="lf-panel lf-debts" aria-live="polite" aria-atomic="true">
        <span className="lf-caption"><Wallet size={18} aria-hidden="true" /> Saldos después del abono</span>
        {accounts.map(account => (
          <div key={account.name}>
            <p>{account.name} · {account.monthlyRate}% mensual <b>{account.remaining ? money(account.remaining) : 'Liquidado'}</b></p>
            <div className="lf-track" aria-hidden="true"><span style={{width: (account.remaining / 3200) * 100 + '%'}} /></div>
          </div>
        ))}
        <p className="lf-interest">Interés del próximo mes <strong>{money(interest)}</strong></p>
      </div>
      <p className="lf-note">{choice
        ? 'Bola de nieve prioriza el saldo menor. Liquidar una cuenta pronto puede motivarte a seguir.'
        : 'Avalancha prioriza la tasa más alta. En este ejemplo, cada peso extra reduce más intereses al ir a la tarjeta.'}
        {extra > 0 && ' Aquí abonas ' + money(extra) + ' ' + (priority === 0 ? 'a la tarjeta.' : 'al préstamo.')}</p>
      <details className="lf-details">
        <summary>¿Cómo estimamos los intereses?</summary>
        <p>Multiplicamos cada saldo restante por su tasa mensual y sumamos ambos resultados. Suponemos abono inmediato a capital y un mes sin compras, otros pagos, impuestos ni cargos. Tu banco podría usar un saldo promedio diario.</p>
      </details>
      <Tip>Si no alcanzas a cubrir los pagos requeridos, contacta a tu institución para conocer tus opciones y sus costos.</Tip>
    </>
  )
}
