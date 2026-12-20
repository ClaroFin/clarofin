import { CircleAlert } from 'lucide-react'

export default function NumberField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  prefix,
  suffix,
  placeholder,
  inputMode = 'decimal',
}) {
  const messageId = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div
        className={`flex items-center rounded-xl border-2 bg-white transition focus-within:ring-4 ${
          error
            ? 'border-bad focus-within:ring-bad/20'
            : 'border-line hover:border-slate-300 focus-within:border-brand focus-within:ring-brand/20'
        }`}
      >
        {prefix && <span className="pl-4 text-base font-semibold text-brand">{prefix}</span>}
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={messageId}
          className={`min-w-0 flex-1 bg-transparent py-3.5 text-lg font-semibold text-ink focus-visible:outline-none! placeholder:font-normal placeholder:text-slate-400 ${
            prefix ? 'pl-2' : 'pl-4'
          } ${suffix ? 'pr-2' : 'pr-4'}`}
        />
        {suffix && (
          <span className="mr-3 rounded-lg bg-canvas px-2 py-1 text-xs font-bold uppercase tracking-wide text-muted">
            {suffix}
          </span>
        )}
      </div>

      {error ? (
        <p id={messageId} role="alert" className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-bad-ink">
          <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={messageId} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
