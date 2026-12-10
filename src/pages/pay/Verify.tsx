import { useMemo, useState, type FormEvent } from 'react'
import { useT } from '../../i18n'
import { formatValue, parseEtb } from '../../lib/money'
import { navigate } from '../../lib/router'
import { allDrivers, useAppState } from '../../lib/store'
import { setDraft } from '../../lib/paymentFlow'
import { ActionBar, AppBar, AppScreen } from '../../components/chrome'
import { Icon } from '../../components/Icon'
import { Button } from '../../components/ui'
import { DriverCard } from './views'
import { NotFound } from '../NotFound'

const JIMMA_ROUTES = [
  { label: 'JIT ↔ Merkato', minor: 1500 },
  { label: 'Main Campus ↔ Kochi', minor: 1000 },
  { label: 'Bishishe ↔ Agaro Rd', minor: 2000 },
  { label: 'Hermata ↔ Ajip', minor: 1500 },
  { label: 'Airport / Ginjo', minor: 3000 },
]
const MIN = 100
const MAX = 500_000

export function VerifyPage({ driverId, presetMinor }: { driverId: string; presetMinor?: number }) {
  const t = useT()
  const state = useAppState()
  const driver = useMemo(() => allDrivers(state).find((d) => d.id === driverId), [state, driverId])
  const [raw, setRaw] = useState(presetMinor ? formatValue(presetMinor).replace(/,/g, '') : '')
  type FareMode = "single" | "x2" | "x3" | "div2" | "div3";
  const [fareMode, setFareMode] = useState<FareMode>("single")
  const [touched, setTouched] = useState(false)

  if (!driver) return <NotFound />

  const minor = parseEtb(raw)
  const shareMinor = minor !== null ? (fareMode === "x2" ? minor * 2 : fareMode === "x3" ? minor * 3 : fareMode === "div2" ? Math.ceil(minor / 2) : fareMode === "div3" ? Math.ceil(minor / 3) : minor) : null
  const valid = shareMinor !== null && shareMinor >= MIN && shareMinor <= MAX
  const showError = touched && raw !== '' && !valid

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid || shareMinor === null) return
    setDraft({ driverId: driver.id, fareMinor: shareMinor, walletId: 'wallet-a', outcome: 'success' })
    navigate(`/pay/${driver.id}/review`)
  }

  return (
    <AppScreen>
      <AppBar back="/pay" title={t.verify.title} />
      <form className="screen" onSubmit={submit} noValidate>
        <div className="screen__body">
          <DriverCard driver={driver} />
          <p className="verify__match"><Icon name="info" size={16} />{t.verify.match}</p>

          <div className={`fare${showError ? ' fare--error' : ''}`}>
            <label htmlFor="fare" className="fare__label">{t.verify.fare}</label>
            <div className="fare__input">
              <span className="fare__cur" aria-hidden="true">ETB</span>
              <input
                id="fare"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={raw}
                onChange={(e) => setRaw(e.target.value.replace(/[^\d.]/g, ''))}
                onBlur={() => setTouched(true)}
                aria-invalid={showError || undefined}
                aria-describedby="fare-desc"
              />
            </div>
            <p id="fare-desc" className="fare__desc" role={showError ? 'alert' : undefined}>
              {showError ? t.verify.fareError : t.verify.fareHint}
            </p>

            <div className="chips" role="group" aria-label="Jimma Route Presets">
              {JIMMA_ROUTES.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  className={`chip${minor === r.minor ? ' is-on' : ''}`}
                  aria-pressed={minor === r.minor}
                  onClick={() => { setRaw(String(r.minor / 100)); setTouched(true) }}
                >
                  {r.label} · {r.minor / 100}
                </button>
              ))}
            </div>

            <div className="chips" role="group" aria-label="Group or Split Fare" style={{ marginTop: 8 }}>
              {([
                ["single", "1 Seat"],
                ["x2", "× 2 Seats"],
                ["x3", "× 3 Seats"],
                ["div2", "÷ 2 Split"],
                ["div3", "÷ 3 Split"],
              ] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  className={`chip${fareMode === mode ? " is-on" : ""}`}
                  aria-pressed={fareMode === mode}
                  onClick={() => setFareMode(mode)}
                >
                  {label}
                </button>
              ))}
            </div>

            {fareMode !== "single" && shareMinor !== null && (
              <p className="fare__desc" style={{ fontWeight: 600, marginTop: 6 }}>
                {fareMode.startsWith("x")
                  ? `Paying for ${fareMode.slice(1)} seats: ETB ${(shareMinor / 100).toFixed(2)}`
                  : `Your split share (1/${fareMode.slice(3)}): ETB ${(shareMinor / 100).toFixed(2)}`}
              </p>
            )}
          </div>
        </div>
        <ActionBar note={<span className="muted">{t.verify.notMatch}</span>}>
          <Button type="submit" block arrow>{t.verify.review}</Button>
        </ActionBar>
      </form>
    </AppScreen>
  )
}
