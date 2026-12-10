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
  const [splitBy, setSplitBy] = useState<1 | 2 | 3>(1)
  const [touched, setTouched] = useState(false)

  if (!driver) return <NotFound />

  const minor = parseEtb(raw)
  const shareMinor = minor !== null ? Math.ceil(minor / splitBy) : null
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

            <div className="chips" role="group" aria-label="Split Fare" style={{ marginTop: 8 }}>
              {([1, 2, 3] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`chip${splitBy === n ? ' is-on' : ''}`}
                  aria-pressed={splitBy === n}
                  onClick={() => setSplitBy(n)}
                >
                  {n === 1 ? '1 Rider (Full)' : `÷ ${n} Riders`}
                </button>
              ))}
            </div>

            {splitBy > 1 && shareMinor !== null && (
              <p className="fare__desc" style={{ fontWeight: 600, marginTop: 6 }}>
                Your split share (1/{splitBy}): ETB {(shareMinor / 100).toFixed(2)}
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
