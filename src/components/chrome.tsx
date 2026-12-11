import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { LANGS, setLang, useLang, useT, type Lang } from '../i18n'
import { DICTS } from '../i18n'
import { Icon } from './Icon'
import { Link } from '../lib/router'
import { Logo } from './Brand'

/* ── Language switch ─────────────────────────────────────── */

export function ThemeToggle({ tone = "ink" }: { tone?: "ink" | "light" }) {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");
  useEffect(() => {
    const sync = () => setDark(document.documentElement.dataset.theme === "dark");
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);
  const toggle = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("taxipay-theme", next); } catch {}
    setDark(!dark);
  };
  return (
    <button
      type="button"
      data-global-theme-toggle="true"
      data-tone={tone}
      onClick={toggle}
      aria-label={dark ? "Light mode" : "Dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      className="theme-toggle-btn"
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "36px",
        minWidth: "36px",
        height: "36px",
        padding: 0,
        borderRadius: "999px",
        backgroundColor: "#0f172a",
        border: "1.5px solid rgba(248, 250, 252, 0.45)",
        cursor: "pointer",
        flexShrink: 0,
        visibility: "visible",
        opacity: 1,
      }}
    >
      {dark ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", stroke: "#fbbf24" }}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", stroke: "#f8fafc" }}>
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      )}
    </button>
  );
}

export function LangSwitch({ tone = 'ink' }: { tone?: 'ink' | 'light' }) {
  const lang = useLang()
  const t = useT()
  const [open, setOpen] = useState(false)
  const labels: Record<Lang, string> = {
    en: 'English',
    om: 'Afaan Oromoo',
    am: 'አማርኛ',
  }

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
      <ThemeToggle tone={tone} />
      <button
        type="button"
        className={`lang-btn lang-btn--${tone}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={t.common.language}
        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
      >
        <Icon name="globe" size={15} />
        <span>{DICTS[lang].meta.short}</span>
        <Icon name="chevronDown" size={14} />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={t.common.language}
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            minWidth: '165px',
            background: 'var(--paper, #ffffff)',
            color: 'var(--ink, #0a1a33)',
            border: '1px solid var(--rule, #dcd6cb)',
            borderRadius: '14px',
            padding: '6px',
            boxShadow: '0 12px 28px rgba(10, 26, 51, 0.18)',
            zIndex: 50,
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
          }}
        >
          {LANGS.map((l: Lang) => (
            <button
              key={l}
              type="button"
              role="option"
              aria-selected={l === lang}
              lang={l}
              onClick={() => {
                setLang(l)
                setOpen(false)
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                padding: '9px 12px',
                border: 'none',
                borderRadius: '10px',
                background: l === lang ? 'var(--blue-wash, rgba(37, 99, 235, 0.1))' : 'transparent',
                color: 'inherit',
                fontWeight: l === lang ? 600 : 400,
                fontSize: '0.9rem',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span>{labels[l]}</span>
              {l === lang && <Icon name="check" size={15} strokeWidth={2.2} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Compact language control for app bars: one button, choices in a sheet. */
export function LangMenu({ tone = 'ink' }: { tone?: 'ink' | 'light' }) {
  const lang = useLang()
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
      <ThemeToggle tone={tone} />
      <button type="button" className={`lang-btn lang-btn--${tone}`} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`${t.common.language}: ${DICTS[lang].lang[lang]}`}>
        <Icon name="globe" size={17} />
        <span lang={lang}>{DICTS[lang].meta.short}</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.common.language}>
        <ul className="lang-list">
          {LANGS.map((l) => (
            <li key={l}>
              <button type="button" className="lang-list__opt" aria-pressed={l === lang} lang={l} onClick={() => { setLang(l); setOpen(false) }}>
                <span>{DICTS[l].lang[l]}</span>
                {l === lang && <Icon name="check" size={18} strokeWidth={2.2} />}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
      </div>
    </>
  )
}

/* ── App bar for the passenger and driver apps ───────────── */
export function AppBar({ title, back, right, tone = 'ink' }: { title?: string; back?: string | (() => void); right?: ReactNode; tone?: 'ink' | 'light' }) {
  const t = useT()
  return (
    <header className={`appbar appbar--${tone}`}>
      <div className="appbar__side">
        {back ? (
          typeof back === 'string' ? (
            <Link to={back} className="icon-btn" aria-label={t.common.back}><Icon name="arrowLeft" /></Link>
          ) : (
            <button type="button" className="icon-btn" aria-label={t.common.back} onClick={back}><Icon name="arrowLeft" /></button>
          )
        ) : (
          <Link to="/" className="appbar__home" aria-label="TaxiPay home"><Logo size={26} tone={tone === 'light' ? 'light' : 'ink'} /></Link>
        )}
      </div>
      {title && <h1 className="appbar__title">{title}</h1>}
      <div className="appbar__side appbar__side--end" style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
        {right ? (<><ThemeToggle tone={tone} />{right}</>) : (<><ThemeToggle tone={tone} /><LangMenu tone={tone} /></>)}
      </div>
    </header>
  )
}

/** The app column: a phone-width surface, centred on larger screens. */
export function AppScreen({ children, tone = 'ivory', className }: { children: ReactNode; tone?: 'ivory' | 'paper' | 'night'; className?: string }) {
  return (
    <div className={`app app--${tone}`}>
      <main id="main" className={`app__col ${className ?? ''}`}>{children}</main>
    </div>
  )
}

/** Sticky bottom action area: primary action always under the thumb. */
export function ActionBar({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="actionbar">
      {note && <div className="actionbar__note">{note}</div>}
      <div className="actionbar__row">{children}</div>
    </div>
  )
}

/* ── Toasts ──────────────────────────────────────────────── */
type Toast = { id: number; text: string; tone: 'success' | 'info' }
let toasts: Toast[] = []
const toastListeners = new Set<() => void>()
let toastId = 0

export function toast(text: string, tone: Toast['tone'] = 'info') {
  const id = ++toastId
  toasts = [...toasts, { id, text, tone }]
  toastListeners.forEach((l) => l())
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== id)
    toastListeners.forEach((l) => l())
  }, 4200)
}

export function Toaster() {
  const list = useSyncExternalStore((l) => (toastListeners.add(l), () => toastListeners.delete(l)), () => toasts, () => toasts)
  return (
    <div className="toaster" role="status" aria-live="polite">
      {list.map((x) => (
        <div key={x.id} className={`toast toast--${x.tone}`}>
          <Icon name={x.tone === 'success' ? 'check' : 'info'} size={18} strokeWidth={2.2} />
          {x.text}
        </div>
      ))}
    </div>
  )
}

/* ── Sheet: native <dialog> (focus trap, Esc, inert background for free) ── */
export function Sheet({ open, onClose, title, children, variant = 'bottom' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; variant?: 'bottom' | 'full' }) {
  const ref = useRef<HTMLDialogElement>(null)
  const t = useT()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    // Backdrop click is a pointer convenience; Esc and the close button cover keyboard users.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog ref={ref} className={`sheet sheet--${variant}`} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="sheet__body">
        <div className="sheet__head">
          <h2 className="t-title">{title}</h2>
          <button type="button" className="icon-btn" aria-label={t.common.close} onClick={onClose}><Icon name="x" /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
