import { useEffect, useMemo, useRef, useState } from 'react'
import { fmt, locale, useLang, useT } from '../../i18n'
import { EXAMPLE_DRIVERS, shortName, type PaymentStatus, type Transaction } from '../../lib/domain'
import { exampleHistory } from '../../lib/examples'
import { formatEtb, formatValue } from '../../lib/money'
import { currentDriver, signInAsExample, selectDriver, signOut, transactionsFor, useAppState , syncFromBackend } from '../../lib/store'
import { AppBar, AppScreen, toast } from '../../components/chrome'
import { Icon } from '../../components/Icon'
import { Mark } from '../../components/Brand'
import { Button, ExampleTag, Plate, SimulatedTag, StatusBadge } from '../../components/ui'

function playPaymentChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }
    const now = ctx.currentTime
    const notes = [880, 1318.5]
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.14)
      gain.gain.setValueAtTime(0.001, now + idx * 0.14)
      gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.14 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.34)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.14)
      osc.stop(now + idx * 0.14 + 0.36)
    })
  } catch {
    // Audio blocked before user interaction
  }
}

function showSystemNotification(title: string, body: string) {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return
    if (Notification.permission === 'granted') {
      new Notification(title, { body, tag: 'taxipay-payment' })
    }
  } catch {
    // Ignore on unsupported mobile webviews
  }
}

export function DriverHome() {
  const state = useAppState()
  const driver = currentDriver(state)
  return driver ? <Dashboard /> : <Welcome />
}

function Welcome() {
  const t = useT()
  const explore = () => {
    const d = EXAMPLE_DRIVERS[0]
    signInAsExample(d.id, exampleHistory(d))
  }
  return (
    <AppScreen tone="night">
      <AppBar tone="light" />
      <div className="screen on-dark driver-welcome">
        <div className="screen__body">
          <Mark size={64} variant="disc" className="driver-welcome__mark" />
          <h1 className="display t-d1">{t.driver.welcomeTitle}</h1>
          <p className="t-lead driver-welcome__lead">{t.driver.welcomeLead}</p>
          <ol className="driver-welcome__steps">
            <li><Icon name="user" size={20} />{t.register.you}</li>
            <li><Icon name="qr" size={20} />{t.qr.title}</li>
            <li><Icon name="wallet" size={20} />{t.drivers.b2}</li>
          </ol>
        </div>
        <div className="actionbar actionbar--dark">
          <div className="actionbar__row">
            <Button variant="light" block arrow to="/driver/register">{t.driver.register}</Button>
            <Button variant="ghost" block onClick={explore}>{t.driver.explore}</Button>
          </div>
        </div>
      </div>
    </AppScreen>
  )
}

type Filter = 'all' | PaymentStatus

function Dashboard() {
  const t = useT()
  const lang = useLang()
  const state = useAppState()
  const driver = currentDriver(state)!
  const txs = useMemo(() => transactionsFor(state, driver.id), [state, driver.id])
  const today = useMemo(() => {
    const doneToday = txs
      .filter((x) => x.status === 'completed' && sameDay(x.createdAt))
      .sort((a, b) => a.createdAt - b.createdAt)
    const TRIP_WINDOW_MS = 20 * 60 * 1000
    let trips = 0
    let lastTs = -Infinity
    for (const item of doneToday) {
      if (item.createdAt - lastTs > TRIP_WINDOW_MS) {
        trips += 1
      }
      lastTs = item.createdAt
    }
    const minor = doneToday.reduce((sum, x) => sum + x.receiveMinor, 0)
    return { minor, trips, payments: doneToday.length }
  }, [txs])
  useEffect(() => {
    const id = setInterval(() => { void syncFromBackend() }, 2500)
    return () => clearInterval(id)
  }, [])
  const [filter, setFilter] = useState<Filter>('all')
  const [fresh, setFresh] = useState<string | null>(null)
  const [incomingBanner, setIncomingBanner] = useState<{ id: string; etb: string; wallet: string } | null>(null)
  const seen = useRef<Set<string> | null>(null)

  useEffect(() => {
    void syncFromBackend()
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission().catch(() => {})
    }
    const timer = window.setInterval(() => {
      void syncFromBackend()
    }, 2500)
    return () => window.clearInterval(timer)
  }, [])

  // Announce payments that arrive while the dashboard is open (e.g. from the passenger tab).
  useEffect(() => {
    const done = txs.filter((x) => x.status === 'completed' && !x.example)
    if (seen.current) {
      const n = done.find((x) => !seen.current!.has(x.id))
      if (n) {
        toast(`${t.driver.newPayment} · ${formatEtb(n.receiveMinor)} · ${t.common.simulated}`, 'success')
        setFresh(n.id)
        try {
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
          if (AudioCtx) {
            const ctx = new AudioCtx()
            const now = ctx.currentTime
            ;[587.33, 880].forEach((freq, idx) => {
              const osc = ctx.createOscillator()
              const gain = ctx.createGain()
              osc.type = 'sine'
              osc.frequency.setValueAtTime(freq, now + idx * 0.14)
              gain.gain.setValueAtTime(0.001, now + idx * 0.14)
              gain.gain.exponentialRampToValueAtTime(0.28, now + idx * 0.14 + 0.03)
              gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.35)
              osc.connect(gain)
              gain.connect(ctx.destination)
              osc.start(now + idx * 0.14)
              osc.stop(now + idx * 0.14 + 0.36)
            })
          }
          if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel()
            const etb = (n.receiveMinor / 100).toFixed(2)
        setIncomingBanner({ id: n.id, etb, wallet: n.senderWallet || 'Wallet A' })
        playPaymentChime()
        showSystemNotification(
          `TaxiPay · +${etb} ETB`,
          `Payment received from ${n.senderWallet || 'Passenger'}`
        )
        window.setTimeout(() => {
          setIncomingBanner((cur) => (cur?.id === n.id ? null : cur))
        }, 6500)
            const msg = lang === 'om'
              ? `Kaffaltiin birrii ${etb} ${driver.name}f gaheera.`
              : lang === 'am'
                ? `ለ${driver.name} የ${etb} ብር ክፍያ ደርሷል።`
                : `Payment received: ${etb} birr for ${driver.name}.`
            const utter = new SpeechSynthesisUtterance(msg)
            utter.lang = lang === 'am' ? 'am-ET' : lang === 'om' ? 'om-ET' : 'en-US'
            utter.rate = 0.98
            window.speechSynthesis.speak(utter)
          }
        } catch {}
      }
    }
    seen.current = new Set(done.map((x) => x.id))
  }, [txs, t])

  const shown = filter === 'all' ? txs : txs.filter((x) => x.status === filter)
  const time = new Intl.DateTimeFormat(locale(lang), { hour: '2-digit', minute: '2-digit' })
  const day = new Intl.DateTimeFormat(locale(lang), { weekday: 'short', day: 'numeric', month: 'short' })
  const anyExample = txs.some((x) => x.example)

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: t.driver.filterAll },
    { id: 'completed', label: t.status.received },
    { id: 'pending', label: t.status.pending },
    { id: 'failed', label: t.status.failed },
    { id: 'cancelled', label: t.status.cancelled },
  ]

  const exportShiftCsv = () => {
    const rows = [
      ["Transaction ID", "Driver Code", "Driver Name", "Plate", "Amount (ETB)", "Payer Wallet", "Status", "Timestamp"],
      ...txs.map((x) => [
        x.id,
        driver.code,
        driver.name,
        driver.plate,
        (x.receiveMinor / 100).toFixed(2),
        x.senderWallet,
        x.status,
        new Date(x.createdAt).toISOString(),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => JSON.stringify(String(v))).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `taxipay-${driver.code}-shift-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppScreen>
      {incomingBanner && (
        <div
          role="status"
          aria-live="polite"
          style={{
            margin: '10px 0 4px',
            padding: '12px 14px',
            borderRadius: '14px',
            background: 'rgba(16, 185, 129, 0.16)',
            border: '1px solid rgba(16, 185, 129, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#34d399', letterSpacing: '0.03em' }}>
              LIVE PAYMENT RECEIVED
            </div>
            <div style={{ fontSize: '15px', fontWeight: 700, marginTop: '2px' }}>
              +{incomingBanner.etb} ETB · from {incomingBanner.wallet}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIncomingBanner(null)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'inherit',
              fontSize: '16px',
              cursor: 'pointer',
              padding: '4px 6px',
            }}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}
      <AppBar />
      <div className="screen">
        <div className="screen__body dash">
          {(driver.example || anyExample) && (
            <p className="note note--example"><Icon name="info" size={16} />{t.driver.exampleBanner}</p>
          )}
          <section className="earn" aria-labelledby="earn-h">
            <div className="earn__top">
              <p className="earn__hello">{fmt(t.driver.greeting, { name: shortName(driver.name).split(' ')[0] })}</p>
              <SimulatedTag />
            </div>
            <h1 id="earn-h" className="earn__label">{t.driver.today}</h1>
            <p className="earn__value num"><span className="earn__cur">ETB</span>{formatValue(today.minor)}</p>
            <p className="earn__trips">{today.trips === 1 ? t.driver.trip : fmt(t.driver.trips, { n: today.trips })} · {today.payments} {today.payments === 1 ? 'payment' : 'payments'}</p>
            <div className="earn__actions">
              <Button variant="light" icon="qr" to="/driver/qr">{t.driver.showQr}</Button>
              <Button variant="ghost" icon="print" to="/driver/sticker">{t.driver.sticker}</Button>
            <Button variant="ghost" onClick={exportShiftCsv}>Export Shift CSV</Button>
          <Button
            variant="ghost"
            onClick={() => {
              playPaymentChime()
              showSystemNotification('TaxiPay · +15.00 ETB', 'Sound & notification test')
            }}
          >
            Test sound
          </Button>
            </div>
          </section>

          <section aria-labelledby="hist-h" className="history">
            <div className="history__head">
              <h2 id="hist-h" className="t-title">{t.driver.history}</h2>
            </div>
            <div className="tabs" role="group" aria-label={t.driver.history}>
              {filters.map((f) => (
                <button key={f.id} type="button" aria-pressed={filter === f.id} className="tab" onClick={() => setFilter(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
            <div aria-live="polite">
              {shown.length === 0 ? (
                <p className="empty-row">{txs.length === 0 ? t.driver.empty : t.driver.emptyFilter}</p>
              ) : (
                <ul className="tx-list">
                  {shown.map((x) => <TxRow key={x.id} tx={x} fresh={x.id === fresh} when={sameDay(x.createdAt) ? time.format(x.createdAt) : day.format(x.createdAt)} />)}
                </ul>
              )}
            </div>
          </section>

          <section className="profile" aria-labelledby="prof-h">
            <h2 id="prof-h" className="t-title">{t.driver.profile}</h2>
            <dl className="facts">
              <div><dt>{t.common.plate}</dt><dd><Plate plate={driver.plate} size="s" /></dd></div>
              <div><dt>{t.scan.codeLabel}</dt><dd className="mono">{driver.code}</dd></div>
              <div><dt>{t.common.walletAddress}</dt><dd className="mono">{driver.walletAddress.replace('https://', '$')}</dd></div>
            </dl>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginTop: "12px" }}>
            <span style={{ fontSize: "12px", opacity: 0.75 }}>{t.nav.drivers}:</span>
            {state.registered.filter((d) => d.id === driver.id).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => selectDriver(d.id)}
                style={{
                  padding: "5px 10px",
                  borderRadius: "999px",
                  border: d.id === driver.id ? "1.5px solid #0f172a" : "1px solid rgba(15, 23, 42, 0.2)",
                  background: d.id === driver.id ? "#0f172a" : "#ffffff",
                  color: d.id === driver.id ? "#ffffff" : "#0f172a",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                {d.code} · {d.name.split(" ")[0]}
              </button>
            ))}
            <a
              href="#/driver/register"
              style={{
                padding: "5px 10px",
                borderRadius: "999px",
                border: "1px dashed rgba(15, 23, 42, 0.35)",
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
                color: "inherit"
              }}
            >
              + {t.driver.register}
            </a>
          </div>
          <Button variant="secondary" size="m" icon="logout" onClick={signOut}>{t.driver.signOut}</Button>
          </section>
        </div>
      </div>
    </AppScreen>
  )
}

const sameDay = (ts: number) => new Date(ts).toDateString() === new Date().toDateString()

function TxRow({ tx, when, fresh }: { tx: Transaction; when: string; fresh: boolean }) {
  return (
    <li className={`tx${fresh ? ' tx--fresh' : ''}`}>
      <span className={`tx__icon tx__icon--${tx.status}`} aria-hidden="true">
        <Icon name={tx.status === 'completed' ? 'arrowLeft' : tx.status === 'pending' ? 'clock' : tx.status === 'failed' ? 'alert' : 'x'} size={16} strokeWidth={2.2} />
      </span>
      <span className="tx__main">
        <span className={`tx__amount num${tx.status === 'completed' ? '' : ' is-muted'}`}>{formatEtb(tx.receiveMinor)}</span>
        <span className="tx__meta">{when} · {tx.senderWallet}{tx.example && <> · <ExampleTag /></>}</span>
      </span>
      <StatusBadge status={tx.status} receivedLabel />
    </li>
  )
}
