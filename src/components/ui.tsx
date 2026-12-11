import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from '../lib/router'
import { useT } from '../i18n'
import type { PaymentStatus } from '../lib/domain'
import { Icon, type IconName } from './Icon'

/* ── Button ─────────────────────────────────────────────────
 * Variants: primary (ink) · light (white, on photos/dark) · secondary
 * (outlined) · ghost (text). Sizes: l (52px, default) · m (44px).
 * Renders a router link when `to` is given, an <a> for `href`. */
type ButtonVariant = 'primary' | 'light' | 'secondary' | 'ghost' | 'danger'
type ButtonProps = {
  variant?: ButtonVariant
  size?: 'l' | 'm'
  icon?: IconName
  iconEnd?: IconName
  arrow?: boolean
  block?: boolean
  to?: string
  href?: string
  loading?: boolean
} & ButtonHTMLAttributes<HTMLButtonElement>

export function Button({ variant = 'primary', size = 'l', icon, iconEnd, arrow, block, to, href, loading, children, className, ...rest }: ButtonProps) {
  const cls = `btn btn--${variant} btn--${size}${block ? ' btn--block' : ''}${arrow ? ' btn--arrow' : ''}${className ? ` ${className}` : ''}`
  const isLightPill = variant === 'light' || variant === 'secondary' || variant === 'primary';
  const pillStyle = isLightPill
    ? { backgroundColor: '#ffffff', color: '#071a3d', borderColor: '#cbd5e1' }
    : undefined;
  const inner = (
    <>
      {icon && <Icon name={icon} size={size === 'm' ? 18 : 20} />}
      <span className="btn__label" style={isLightPill ? { color: '#071a3d' } : undefined}>{children}</span>
      {iconEnd && <Icon name={iconEnd} size={18} />}
      {arrow && (
        <span className="btn__arrow" aria-hidden="true">
          <Icon name="arrowRight" size={16} strokeWidth={2.2} />
        </span>
      )}
      {loading && <span className="btn__spinner" aria-hidden="true" />}
    </>
  )
  if (to) return <Link to={to} className={cls} style={pillStyle}>{inner}</Link>
  if (href) return <a href={href} className={cls} style={pillStyle}>{inner}</a>
  return (
    <button className={cls} style={pillStyle} aria-busy={loading || undefined} {...rest}>
      {inner}
    </button>
  )
}

/* ── Status badge ──────────────────────────────────────────
 * Colour + icon + word, never colour alone. "Simulated" is a separate,
 * dashed tag so it can sit beside any state and is never mistaken for one. */
const statusIcon: Record<PaymentStatus, IconName> = { pending: 'clock', completed: 'check', failed: 'alert', cancelled: 'x' }

export function StatusBadge({ status, receivedLabel }: { status: PaymentStatus; receivedLabel?: boolean }) {
  const t = useT()
  const label = status === 'completed' && receivedLabel ? t.status.received : t.status[status]
  return (
    <span className={`badge badge--${status}`}>
      <Icon name={statusIcon[status]} size={13} strokeWidth={2.4} />
      {label}
    </span>
  )
}

export function SimulatedTag({ size = 's' }: { size?: 's' | 'm' }) {
  const t = useT()
  return (
    <span className={`sim-tag sim-tag--${size}`} title={t.common.simulatedNote}>
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 1.6" /></svg>
      {t.common.simulated}
    </span>
  )
}

export function ExampleTag() {
  const t = useT()
  return <span className="example-tag">{t.common.example}</span>
}

/* ── Fields ────────────────────────────────────────────────
 * Label above, hint below, error replaces hint and is announced. */
type FieldProps = {
  label: string
  hint?: string
  error?: string | null
  prefix?: ReactNode
} & InputHTMLAttributes<HTMLInputElement>

export function TextField({ label, hint, error, prefix, id, className, ...rest }: FieldProps) {
  const auto = useId()
  const fid = id ?? auto
  const describedBy = `${fid}-desc`
  return (
    <div className={`field${error ? ' field--error' : ''}${className ? ` ${className}` : ''}`}>
      <label htmlFor={fid} className="field__label">{label}</label>
      <div className="field__control">
        {prefix && <span className="field__prefix">{prefix}</span>}
        <input id={fid} aria-invalid={error ? true : undefined} aria-describedby={hint || error ? describedBy : undefined} {...rest} />
      </div>
      {(error || hint) && (
        <p id={describedBy} className="field__desc" role={error ? 'alert' : undefined}>
          {error && <Icon name="alert" size={14} />}
          {error ?? hint}
        </p>
      )}
    </div>
  )
}

/** Segmented control built on radio inputs, so arrow keys and screen readers work natively. */
export function Segmented<T extends string>({ legend, name, value, options, onChange }: {
  legend: string
  name: string
  value: T
  options: { value: T; label: string; icon?: IconName }[]
  onChange: (v: T) => void
}) {
  return (
    <fieldset className="segmented">
      <legend className="field__label">{legend}</legend>
      <div className="segmented__track">
        {options.map((o) => (
          <label key={o.value} className={`segmented__opt${o.value === value ? ' is-on' : ''}`}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
            {o.icon && <Icon name={o.icon} size={18} />}
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Checkbox({ label, checked, onChange, error }: { label: string; checked: boolean; onChange: (v: boolean) => void; error?: string | null }) {
  const id = useId()
  return (
    <div className={`check${error ? ' check--error' : ''}`}>
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-e` : undefined} />
      <label htmlFor={id}>
        <span className="check__box" aria-hidden="true"><Icon name="check" size={14} strokeWidth={2.6} /></span>
        {label}
      </label>
      {error && <p id={`${id}-e`} className="field__desc" role="alert"><Icon name="alert" size={14} />{error}</p>}
    </div>
  )
}

/* ── Avatar (initials) ────────────────────────────────────── */
export function Avatar({ text, size = 44, tone = 'ink' }: { text: string; size?: number; tone?: 'ink' | 'blue' }) {
  return <span className={`avatar avatar--${tone}`} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">{text}</span>
}

/* ── Plate: the one detail a passenger must compare ───────── */
export function Plate({ plate, size = 'm' }: { plate: string; size?: 's' | 'm' | 'l' }) {
  return <span className={`plate plate--${size}`}>{plate}</span>
}
