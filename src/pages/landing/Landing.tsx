import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { fmt, useLang, useT } from '../../i18n'
import { EXAMPLE_DRIVERS, SENDER_WALLETS } from '../../lib/domain'
import { feeFor, formatEtb, formatValue } from '../../lib/money'
import { payLink } from '../../lib/qr'
import { Link } from '../../lib/router'
import { prefersReducedMotion, useCountUp, useInView, useParallax, useReveal } from '../../lib/motion'
import { LangSwitch, Sheet } from '../../components/chrome'
import { Logo, Mark } from '../../components/Brand'
import { Icon } from '../../components/Icon'
import { QRCode } from '../../components/QRCode'
import { Sticker } from '../../components/Sticker'
import { Button, SimulatedTag } from '../../components/ui'
import { Breakdown, ConsentView, DriverCard, ReceiptHead } from '../pay/views'

const example = EXAMPLE_DRIVERS[0]
const exampleLink = payLink(example, 'https://taxipay.example')
const stagger = (i: number) => ({ '--i': i }) as CSSProperties

function Photo({ name, sizes, alt, className, widths, priority }: { name: string; sizes: string; alt: string; className?: string; widths: [number, number]; priority?: boolean }) {
  const set = (ext: string) => widths.map((w) => `/img/${name}-${w}.${ext} ${w}w`).join(', ')
  return (
    <picture className={className}>
      <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
      <img src={`/img/${name}-${widths[1]}.jpg`} srcSet={set('jpg')} sizes={sizes} alt={alt} decoding="async" fetchPriority={priority ? 'high' : 'auto'} loading={priority ? 'eager' : 'lazy'} />
    </picture>
  )
}

/* ── Navigation ──────────────────────────────────────────── */
function Nav() {
  const t = useT()
  const [solid, setSolid] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    let raf = 0
    const update = () => {
      raf = 0
      const y = window.scrollY
      setSolid(y > window.innerHeight * 0.75)
      // Tuck the bar away while reading downwards; bring it back on any scroll up.
      if (Math.abs(y - last) > 6) { setHidden(y > last && y > window.innerHeight); last = y }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll) }
  }, [])
  const links = [
    ['#how', t.nav.how],
    ['#drivers', t.nav.drivers],
    ['#protocol', t.nav.protocol],
    ['#safety', t.nav.safety],
    ['#/ussd', '*789# USSD'],
  ] as const
  return (
    <>
      <header className={`nav${solid ? ' nav--solid' : ''}${hidden && !open ? ' nav--hidden' : ''}`} onFocus={() => setHidden(false)}>
        <div className="nav__inner">
          <a href="#top" className="nav__logo" aria-label="TaxiPay Jimma"><Logo size={30} tone={solid ? 'ink' : 'light'} showPlace /></a>
          <nav className="nav__links" aria-label="Primary">
            {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <div className="nav__end">
            <LangSwitch tone={solid ? 'ink' : 'light'} />
            <Button size="m" variant={solid ? 'primary' : 'light'} to="/pay" className="nav__cta">{t.nav.pay}</Button>
            <button type="button" className="icon-btn nav__menu" aria-label={t.common.menu} aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" size={22} /></button>
          </div>
        </div>
      </header>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.common.menu} variant="full">
        <nav className="menu on-dark" aria-label="Mobile">
          {links.map(([href, label], i) => <a key={href} href={href} className="menu__link display" style={stagger(i)} onClick={() => setOpen(false)}>{label}</a>)}
          <Link to="/driver" className="menu__link display" style={stagger(links.length)} onClick={() => setOpen(false)}>{t.nav.driverApp}</Link>
          <div className="menu__foot">
            <LangSwitch tone="light" />
            <Button variant="light" block arrow to="/pay" onClick={() => setOpen(false)}>{t.nav.pay}</Button>
          </div>
        </nav>
      </Sheet>
    </>
  )
}

/* ── Hero ─────────────────────────────────────────────────── */
function Hero() {
  const t = useT()
  const ref = useRef<HTMLElement>(null)
  useParallax(ref)
  return (
    <section ref={ref} className="hero on-dark" id="top" aria-labelledby="hero-title">
      <div
        className="hero__photo-frame"
        style={{
          position: 'absolute',
          width: '44vw',
          maxWidth: '640px',
          height: '64vh',
          maxHeight: '500px',
          top: '54%',
          right: '3vw',
          transform: 'translateY(-50%)',
          borderRadius: '24px',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          zIndex: 1,
        }}
      >
        <Photo
          name="hero-pay"
          widths={[900, 1600]}
          sizes="(min-width: 1024px) 44vw, 100vw"
          alt="A taxi passenger paying a fare digitally from their smartphone inside a vehicle"
          priority
        />
      </div>
      <div className="hero__shade" aria-hidden="true" />
      <a
        href="#/pay?route=JIT%20Campus%20%E2%86%92%20Merkato&amount=15"
        style={{
          position: 'absolute',
          right: '6vw',
          bottom: '64px',
          zIndex: 4,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '10px',
          padding: '10px 16px',
          borderRadius: '999px',
          background: 'rgba(10, 26, 51, 0.78)',
          border: '1px solid rgba(96, 165, 250, 0.5)',
          color: '#ffffff',
          fontSize: '13px',
          fontWeight: 500,
          textDecoration: 'none',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.35)',
        }}
      >
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 8px #22c55e' }} />
        <span>Live Demo: JIT → Merkato · <strong>15 ETB</strong> →</span>
      </a>
      <div className="hero__inner">
        <div className="hero__copy">
          <p className="hero__kicker enter" style={stagger(0)}><span aria-hidden="true" className="hero__rule" />{t.hero.built}</p>
          <h1 id="hero-title" className="display t-hero hero__title">
            <span className="ln"><span className="enter" style={stagger(1)}>{t.hero.titleA}</span></span>
            <span className="ln"><em className="enter" style={stagger(2)}>{t.hero.titleB}</em></span>
          </h1>
        </div>
        <div className="hero__foot">
          <p className="t-lead hero__lead enter" style={stagger(4)}>{t.hero.lead}</p>
          <div className="hero__ctas enter" style={stagger(5)}>
          <Button
            variant="light"
            arrow
            onClick={() => {
              const el = document.getElementById('demo');
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            Try the simulated payment
          </Button>
          <Button variant="secondary" to="/driver">{t.hero.ctaDriver}</Button>
        </div>
          <div className="enter" style={{ ...stagger(6), marginTop: '14px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.75)', fontWeight: 500 }}>Try a Jimma route:</span>
            {[
              { label: 'JIT Campus → Merkato', fare: 15 },
              { label: 'Ajip → Kochi', fare: 10 },
              { label: 'Bishishe → Hospital', fare: 12 },
            ].map((r) => (
              <a
                key={r.label}
                href={`#/pay?route=${encodeURIComponent(r.label)}&amount=${r.fare}`}
                style={{
                  fontSize: '12px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  background: 'rgba(255, 255, 255, 0.14)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  color: '#ffffff',
                  textDecoration: 'none',
                  backdropFilter: 'blur(6px)',
                  transition: 'transform 0.18s ease, background 0.18s ease',
                }}
              >
                {r.label} · <strong>{r.fare} ETB</strong>
              </a>
            ))}
          </div>
        </div>
      </div>
      <p className="hero__credit"><span>{t.hero.place}</span> · Instant Mobile Fare Settlement</p>
    </section>
  )
}

/* ── Statement ───────────────────────────────────────────── */
function Statement() {
  const t = useT()
  const points = [
    ['cash', t.statement.p1t, t.statement.p1],
    ['wallet', t.statement.p2t, t.statement.p2],
    ['shield', t.statement.p3t, t.statement.p3],
  ] as const
  return (
    <section className="statement wrap" aria-label={t.statement.p1t}>
      <p className="display t-d2 statement__text" data-reveal>
        {t.statement.textA}<em>{t.statement.textB}</em>
      </p>
      <ul className="statement__points">
        {points.map(([icon, title, body], i) => (
          <li key={title} data-reveal style={stagger(i)}>
            <Icon name={icon} size={22} />
            <h3>{title}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ── Product: four taps ──────────────────────────────────── */
const CANVAS_W = 375

function PhoneShot({ children, tone = 'ivory' }: { children: ReactNode; tone?: 'ivory' | 'paper' | 'night' }) {
  return (
    <div className="phone" aria-hidden="true">
      <div className={`phone__screen phone__screen--${tone}`}>
        <span className="phone__notch" />
        <div className="phone__canvas" style={{ width: CANVAS_W }}>{children}</div>
      </div>
    </div>
  )
}

type ShotProps = { active: boolean }

function ShotScan({ active }: ShotProps) {
  const t = useT()
  return (
    <PhoneShot tone="night">
      <div className={`shot shot--scan on-dark${active ? ' is-playing' : ''}`}>
        <p className="shot__title">{t.scan.title}</p>
        <div className="viewfinder is-demo">
          <span className="viewfinder__c viewfinder__c--tl" /><span className="viewfinder__c viewfinder__c--tr" />
          <span className="viewfinder__c viewfinder__c--bl" /><span className="viewfinder__c viewfinder__c--br" />
          <div className="shot__qr"><QRCode value={exampleLink} label="" size={170} /></div>
          <span className="viewfinder__sweep" />
        </div>
        <p className="scan__hint">{t.scan.hint}</p>
        <p className="shot__found"><Icon name="check" size={16} strokeWidth={2.4} />{example.code} · {example.plate}</p>
      </div>
    </PhoneShot>
  )
}

function ShotCheck({ active }: ShotProps) {
  const t = useT()
  const minor = useCountUp(1500, active, 1100)
  return (
    <PhoneShot>
      <div className={`shot${active ? ' is-playing' : ''}`}>
        <p className="shot__title shot__title--ink">{t.review.title}</p>
        <DriverCard driver={example} compact />
        <div className="amount amount--l">
          <p className="amount__value num"><span className="amount__cur">ETB</span>{formatValue(minor)}</p>
          <p className="amount__caption">{t.verify.fare}</p>
        </div>
        <Breakdown receiveMinor={1500} feeMinor={0} debitMinor={1500} />
        <span className="shot__btn shot__tap">{fmt(t.review.continueTo, { wallet: 'Wallet A' })}</span>
      </div>
    </PhoneShot>
  )
}

function ShotConfirm({ active }: ShotProps) {
  return (
    <PhoneShot tone="paper">
      <div className={`shot shot--consent${active ? ' is-playing' : ''}`}><ConsentView walletLabel="Wallet A" debitMinor={1500} driver={example} /></div>
    </PhoneShot>
  )
}

function ShotDone({ active }: ShotProps) {
  const t = useT()
  return (
    <PhoneShot tone="paper">
      {/* re-mount on activation so the check mark pops each time */}
      <div className={`shot${active ? ' is-playing' : ''}`} key={active ? 'on' : 'off'}>
        <ReceiptHead minor={1500} driver={example} />
        <dl className="facts">
          <div><dt>{t.common.plate}</dt><dd><span className="plate plate--s">{example.plate}</span></dd></div>
          <div><dt>{t.result.from}</dt><dd>Wallet A</dd></div>
          <div><dt>{t.result.ref}</dt><dd className="mono">TP-SIM-0001</dd></div>
        </dl>
      </div>
    </PhoneShot>
  )
}

const SHOTS = [ShotScan, ShotCheck, ShotConfirm, ShotDone]
const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches

function HowItWorks() {
  const t = useT()
  const steps = [
    { title: t.how.s1t, body: t.how.s1 },
    { title: t.how.s2t, body: t.how.s2 },
    { title: t.how.s3t, body: t.how.s3 },
    { title: t.how.s4t, body: t.how.s4 },
  ]
  const [active, setActive] = useState(0)
  const refs = useRef<(HTMLLIElement | null)[]>([])
  const list = useRef<HTMLOListElement>(null)
  const section = useRef<HTMLElement>(null)
  const visible = useInView(section)

  // Desktop: the step in the middle of the viewport drives the phone.
  useEffect(() => {
    if (!isDesktop()) return
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: '-45% 0px -45% 0px' },
    )
    refs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  // Mobile: a swipeable carousel; the card nearest the start edge is active.
  useEffect(() => {
    const el = list.current
    if (!el) return
    let raf = 0
    const onScroll = () => {
      if (isDesktop() || raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const card = el.children[0] as HTMLElement | undefined
        if (!card) return
        const step = card.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0)
        setActive(Math.max(0, Math.min(steps.length - 1, Math.round(el.scrollLeft / step))))
      })
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => { cancelAnimationFrame(raf); el.removeEventListener('scroll', onScroll) }
  }, [steps.length])

  const go = useCallback((i: number) => {
    const target = refs.current[i]
    const el = list.current
    if (!target || !el) return
    const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth'
    if (isDesktop()) target.scrollIntoView({ block: 'center', behavior })
    else el.scrollTo({ left: target.offsetLeft - el.offsetLeft, behavior })
    setActive(i)
  }, [])

  return (
    <section id="how" ref={section} className="how" aria-labelledby="how-title">
      <div className="wrap how__grid">
        <div className="how__text">
          <header className="how__head" data-reveal>
            <h2 id="how-title" className="display t-d1">{t.how.title}</h2>
            <p className="t-lead muted">{t.how.lead}</p>
          </header>
          <ol ref={list} className="how__steps" style={{ '--progress': (active + 1) / steps.length } as CSSProperties}>
            {steps.map((s, i) => {
              const Shot = SHOTS[i]
              return (
                <li key={i} data-i={i} ref={(el) => { refs.current[i] = el }} className={`how__step${active === i ? ' is-active' : ''}`} aria-current={active === i ? 'step' : undefined}>
                  <span className="how__num display" aria-hidden="true">{i + 1}</span>
                  <div>
                    <h3 className="t-title"><button type="button" className="how__btn" onClick={() => go(i)}>{s.title}</button></h3>
                    <p className="muted">{s.body}</p>
                  </div>
                  <div className="how__inline-shot"><Shot active={visible && active === i} /></div>
                </li>
              )
            })}
          </ol>
          <div className="how__dots" role="group" aria-label={t.how.title}>
            {steps.map((s, i) => (
              <button key={i} type="button" className="how__dot" aria-label={s.title} aria-pressed={active === i} onClick={() => go(i)} />
            ))}
          </div>
          <Button arrow to="/pay" className="how__try">{t.how.try}</Button>
        </div>
        <div className="how__stage" aria-hidden="true">
          <div className="how__sticky">
            {SHOTS.map((Shot, i) => (
              <div key={i} className={`how__frame${active === i ? ' is-active' : ''}`}><Shot active={visible && active === i} /></div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── Live demo: both sides of one payment ────────────────── */
const FARES = [1000, 1500, 2000, 2500]
type DemoPhase = 'idle' | 'paying' | 'flying' | 'done'
type WalletId = 'wallet-a' | 'wallet-b'

function LiveDemo() {
  const t = useT()
  const [fare, setFare] = useState(1500)
  const [walletId, setWalletId] = useState<WalletId>('wallet-a')
  const [phase, setPhase] = useState<DemoPhase>('idle')
  const [log, setLog] = useState<{ id: number; minor: number; wallet: string }[]>([])
  const timers = useRef<number[]>([])
  const wallet = SENDER_WALLETS.find((w) => w.id === walletId) ?? SENDER_WALLETS[0]
  const fee = feeFor(fare, wallet.feeBasisPoints)
  const total = log.reduce((s, x) => s + x.minor, 0)
  const shownTotal = useCountUp(total, true, 900)
  const busy = phase === 'paying' || phase === 'flying'

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const pay = () => {
    if (busy) return
    const fast = prefersReducedMotion()
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, fast ? Math.min(ms, 60) : ms))
    setPhase('paying')
    at(1100, () => setPhase('flying'))
    at(2000, () => {
      setPhase('done')
      setLog((l) => [{ id: Date.now(), minor: fare, wallet: wallet.label }, ...l].slice(0, 3))
    })
  }
  const change = (fn: () => void) => { fn(); if (phase === 'done') setPhase('idle') }

  return (
    <section id="demo" style={{ scrollMarginTop: "76px" }} className="demo-sec" aria-labelledby="demo-title">
      <div className="wrap demo-sec__grid">
        <header className="demo-sec__head" data-reveal>
          <h2 id="demo-title" className="display t-d1">{t.demo.title}</h2>
          <p className="t-lead muted">{t.demo.lead}</p>
          <p className="demo-sec__note"><SimulatedTag /> {t.demo.note}</p>
        </header>

        <div className={`duo duo--${phase}`} data-reveal style={stagger(1)}>
          <div className="duo__phone">
            <p className="duo__label">{t.demo.passenger}</p>
            <div className="duo__screen">
              <div className="duo__to">
                <span className="avatar avatar--ink" style={{ width: 34, height: 34, fontSize: 12 }}>AK</span>
                <span className="duo__to-text"><strong>{example.name}</strong><span className="plate plate--s">{example.plate}</span></span>
              </div>
              <fieldset className="duo__field" disabled={busy}>
                <legend>{t.demo.fare}</legend>
                <div className="duo__chips">
                  {FARES.map((f) => (
                    <button key={f} type="button" className={`chip${fare === f ? ' is-on' : ''}`} aria-pressed={fare === f} onClick={() => change(() => setFare(f))}>{f / 100}</button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="duo__field" disabled={busy}>
                <legend>{t.review.payWith}</legend>
                <div className="segmented__track">
                  {SENDER_WALLETS.map((w) => (
                    <button key={w.id} type="button" className={`segmented__opt${walletId === w.id ? ' is-on' : ''}`} aria-pressed={walletId === w.id} onClick={() => change(() => setWalletId(w.id as WalletId))}>{w.label}</button>
                  ))}
                </div>
              </fieldset>
              <dl className="duo__sum">
                <div><dt>{t.review.feeExample}</dt><dd className="num">{fee ? formatEtb(fee) : t.review.noFee}</dd></div>
                <div><dt>{t.review.youPay}</dt><dd className="num">{formatEtb(fare + fee)}</dd></div>
              </dl>
              <button type="button" className="duo__pay" onClick={pay} disabled={busy}>
                <span aria-live="polite" className="duo__pay-text">
                  {phase === 'paying' ? <><span className="btn__spinner" />{fmt(t.demo.paying, { wallet: wallet.label.slice(-1) })}</>
                    : phase === 'flying' ? <><span className="btn__spinner" />{t.processing.steps.settle}</>
                    : phase === 'done' ? <><Icon name="check" size={18} strokeWidth={2.4} />{t.demo.paid} · {t.demo.again}</>
                    : fmt(t.demo.pay, { amount: formatEtb(fare + fee) })}
                </span>
              </button>
            {phase === 'done' && log[0] && (
              <div
                role="status"
                aria-live="polite"
                style={{
                  marginTop: '10px',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: 'rgba(34, 197, 94, 0.14)',
                  border: '1px solid rgba(34, 197, 94, 0.45)',
                  fontSize: '12px',
                  lineHeight: 1.45,
                }}
              >
                <div style={{ fontWeight: 800 }}>✓ Simulated Receipt · TP-SIM-{String(log[0].id).slice(-4)}</div>
                <div>Paid <strong>{formatEtb(log[0].minor)}</strong> from <strong>{log[0].wallet}</strong> to <strong>{example.code}</strong> ({example.plate})</div>
                <div style={{ opacity: 0.8 }}>Pilot fee: ETB 0.00 · Settled in browser</div>
              </div>
            )}
            </div>
          </div>

          <div className="duo__rail" aria-hidden="true">
            <span className="duo__line"><span className="duo__packet">{formatValue(fare)}</span></span>
            <span className="duo__rail-label">Interledger (simulated)</span>
          </div>

          <div className="duo__phone duo__phone--driver">
            <p className="duo__label">{t.demo.driver}</p>
            <div className="duo__screen duo__screen--night">
              <div className="duo__earn">
                <span className="duo__earn-label">{t.driver.today}</span>
                <span className="duo__earn-value num"><small>ETB</small>{formatValue(shownTotal)}</span>
              </div>
              <ul className="duo__log" aria-live="polite">
                {log.length === 0 && <li className="duo__empty">{t.driver.empty}</li>}
                {log.map((x) => (
                  <li key={x.id} className="duo__tx">
                    <span className="duo__tx-icon"><Icon name="arrowLeft" size={14} strokeWidth={2.4} /></span>
                    <span className="duo__tx-main"><strong className="num">{formatEtb(x.minor)}</strong><small>{x.wallet}</small></span>
                    <span className="duo__tx-badge">{t.demo.received}</span>
                  </li>
                ))}
              </ul>
              <span className="duo__sim"><SimulatedTag /></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── Drivers ─────────────────────────────────────────────── */
function Drivers() {
  const t = useT()
  const ref = useRef<HTMLElement>(null)
  useParallax(ref)
  return (
    <section id="drivers" ref={ref} className="drivers wrap" aria-labelledby="drivers-title">
      <figure className="drivers__visual" data-reveal>
        <div className="drivers__photo">
          <Photo name="minibus-addis" widths={[800, 1600]} sizes="(min-width: 1024px) 560px, 92vw" alt="A blue-and-white minibus taxi driving towards the camera on a wide road in Addis Ababa, under a cloudy sky" />
        </div>
        <div className="drivers__sticker">
          <Sticker driver={example} link={exampleLink} />
        </div>
        <figcaption className="t-small muted">{t.drivers.photoCaption}</figcaption>
      </figure>
      <div className="drivers__copy">
        <h2 id="drivers-title" className="display t-d1" data-reveal>{t.drivers.title}</h2>
        <p className="t-lead muted" data-reveal style={stagger(1)}>{t.drivers.lead}</p>
        <ul className="ticks">
          {[t.drivers.b1, t.drivers.b2, t.drivers.b3].map((b, i) => <li key={b} data-reveal style={stagger(i + 2)}><Icon name="check" size={18} strokeWidth={2.2} />{b}</li>)}
        </ul>
        <div data-reveal style={stagger(5)}><Button arrow to="/driver">{t.drivers.cta}</Button></div>
      </div>
    </section>
  )
}

/* ── Protocol ────────────────────────────────────────────── */
type Part = 'app' | 'passenger' | 'rail' | 'driver'
/* Which parts of the diagram each step lights up. */
const PROTOCOL_FOCUS: Part[][] = [
  ['app', 'driver'], ['app', 'driver'], ['passenger'], ['passenger', 'app'], ['passenger', 'rail', 'driver'], ['driver', 'app', 'passenger'],
]

function Protocol() {
  const t = useT()
  const steps = [
    [t.protocol.st1t, t.protocol.st1], [t.protocol.st2t, t.protocol.st2], [t.protocol.st3t, t.protocol.st3],
    [t.protocol.st4t, t.protocol.st4], [t.protocol.st5t, t.protocol.st5], [t.protocol.st6t, t.protocol.st6],
  ]
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const ref = useRef<HTMLElement>(null)
  const visible = useInView(ref, '-20% 0px')
  const auto = playing && visible && !prefersReducedMotion()

  useEffect(() => {
    if (!auto) return
    const id = window.setInterval(() => setStep((s) => (s + 1) % steps.length), 3600)
    return () => clearInterval(id)
  }, [auto, steps.length])

  const on = (part: Part) => (PROTOCOL_FOCUS[step].includes(part) ? ' is-on' : '')

  return (
    <section id="protocol" ref={ref} className="protocol on-dark" aria-labelledby="protocol-title">
      <div className="wrap">
        <header className="protocol__head" data-reveal>
          <h2 id="protocol-title" className="display t-d1">{t.protocol.title}</h2>
          <p className="t-lead">{t.protocol.lead}</p>
        </header>
        <div className={`diagram diagram--step-${step}`} data-reveal role="img" aria-label={`${t.protocol.passenger} → ${t.protocol.ilp} → ${t.protocol.driver}. ${t.protocol.app}: ${t.protocol.appDo}`}>
          <div className={`diagram__app${on('app')}`}><Mark size={22} /><strong>{t.protocol.app}</strong><span>{t.protocol.appDo}</span></div>
          <div className="diagram__links" aria-hidden="true"><span className={on('app') && (on('passenger') || step === 3) ? 'is-on' : ''} /><span className={on('app') && on('driver') ? 'is-on' : ''} /></div>
          <div className="diagram__row">
            <div className={`diagram__node${on('passenger')}`}><Icon name="wallet" size={20} /><strong>{t.protocol.passenger}</strong><span>{t.protocol.passengerDo}</span></div>
            <div className={`diagram__rail${on('rail')}`}><span className="diagram__label">{t.protocol.ilp}</span><span className="diagram__line"><span className="diagram__packet" /></span><span className="diagram__sub">{t.protocol.ilpDo}</span></div>
            <div className={`diagram__node${on('driver')}`}><Icon name="wallet" size={20} /><strong>{t.protocol.driver}</strong><span>{t.protocol.driverDo}</span></div>
          </div>
        </div>
        <div className="protocol__controls">
          <button type="button" className="protocol__play" onClick={() => setPlaying((p) => !p)}>
            <Icon name={playing ? 'pause' : 'play'} size={16} />{playing ? t.common.pause : t.common.play}
          </button>
          <span className="protocol__count num" aria-hidden="true">{String(step + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}</span>
        </div>
        <ol className="protocol__steps">
          {steps.map(([title, body], i) => (
            <li key={title} className={step === i ? 'is-active' : ''} data-reveal style={stagger(i)}>
              <button type="button" className="protocol__step" aria-pressed={step === i} onClick={() => { setStep(i); setPlaying(false) }}>
                <span className="protocol__n display">{String(i + 1).padStart(2, '0')}</span>
                <span className="protocol__t">{title}</span>
                <span className="protocol__b">{body}</span>
                {step === i && auto && <span className="protocol__timer" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ── Safety ──────────────────────────────────────────────── */
function Safety() {
  const t = useT()
  const rows = [[t.safety.r1t, t.safety.r1], [t.safety.r2t, t.safety.r2], [t.safety.r3t, t.safety.r3], [t.safety.r4t, t.safety.r4], [t.safety.r5t, t.safety.r5]]
  return (
    <section id="safety" className="safety wrap" aria-labelledby="safety-title">
      <header className="safety__head" data-reveal>
        <h2 id="safety-title" className="display t-d1">{t.safety.title}</h2>
        <p className="t-lead muted">{t.safety.lead}</p>
      </header>
      <dl className="safety__list">
        {rows.map(([k, v], i) => <div key={k} data-reveal style={stagger(i)}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
    </section>
  )
}

/* ── Closing + footer ────────────────────────────────────── */
function Closing() {
  const t = useT()
  const ref = useRef<HTMLElement>(null)
  useParallax(ref)
  return (
    <section ref={ref} className="closing on-dark" aria-labelledby="closing-title">
      <Photo name="any-wallet" widths={[1200, 2400]} sizes="100vw" alt="Passenger paying a fare digitally inside a Jimma minibus taxi using TaxiPay" className="closing__photo" />
      <div className="closing__shade" aria-hidden="true" />
      <div className="closing__inner wrap">
        <h2 id="closing-title" className="display t-hero closing__title" data-reveal>{t.closing.titleA}<br /><em>{t.closing.titleB}</em></h2>
        <p className="t-lead closing__lead" data-reveal style={stagger(1)}>{t.closing.lead}</p>
        <div className="hero__ctas" data-reveal style={stagger(2)}>
          <Button variant="light" arrow to="/pay">{t.closing.ctaPay}</Button>
          <Button variant="secondary" to="/driver">{t.closing.ctaDriver}</Button>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const t = useT()
  return (
    <footer className="footer">
      <div className="wrap footer__grid">
        <div className="footer__brand">
          <Logo size={30} showPlace />
          <p className="t-small muted">{t.footer.team}</p>
        </div>
        <nav className="footer__links" aria-label="Footer">
          <Link to="/pay">{t.nav.pay}</Link>
          <Link to="/driver">{t.nav.driverApp}</Link>
          <Link to="/design">{t.footer.system}</Link>
          <a href="https://openpayments.dev" rel="noreferrer" target="_blank">Open Payments</a>
          <a href="https://interledger.org" rel="noreferrer" target="_blank">Interledger</a>
        </nav>
        <LangSwitch />
        <div className="footer__legal">
          <p>{t.footer.disclaimer}</p>
          <p>
            {t.footer.photos}</p>
          <p>
            {t.footer.photo3}{' '}
            <a className="text-link" href="https://commons.wikimedia.org/wiki/File:Taxi_Addis_Abeba.JPG" target="_blank" rel="noreferrer">1</a>{' · '}
            <a className="text-link" href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>
          </p>
        </div>
      </div>
    </footer>
  )
}

export function Landing() {
  const t = useT()
  const lang = useLang()
  useReveal([lang])
  return (
    <>
      <a href="#main" className="skip-link">{t.nav.skip}</a>
      <Nav />
      <main id="main">
        <Hero />
        <Statement />
        <HowItWorks />
        <LiveDemo />
        <Drivers />
        <Protocol />
        <Safety />
        <Closing />
      </main>
      <Footer />
    </>
  )
}
