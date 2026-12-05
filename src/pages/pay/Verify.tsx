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

const QUICK = [1000, 1500, 2000, 2500, 3000]
const MIN = 100
const MAX = 500_000

export function VerifyPage({ driverId, presetMinor }: { driverId: string; presetMinor?: number }) {
  const t = useT()
  const state = useAppState()
  const driver = useMemo(() => allDrivers(state).find((d) => d.id === driverId), [state, driverId])
  const [raw, setRaw] = useState(presetMinor ? formatValue(presetMinor).replace(/,/g, '') : '')
  const [touched, setTouched] = useState(false)

  if (!driver) return <NotFound />

  const minor = parseEtb(raw)
  const valid = minor !== null && minor >= MIN && minor <= MAX
  const showError = touched && raw !== '' && !valid

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid || minor === null) return
    setDraft({ driverId: driver.id, fareMinor: minor, walletId: 'wallet-a', outcome: 'success' })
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
            <div className="chips" role="group" aria-label={t.verify.fare}>
              {QUICK.map((q) => (
                <button key={q} type="button" className={`chip${minor === q ? ' is-on' : ''}`} aria-pressed={minor === q} onClick={() => { setRaw(String(q / 100)); setTouched(true) }}>
                  {q / 100}
                </button>
              ))}
            </div>
          </div>
        </div>
        <ActionBar note={<span className="muted">{t.verify.notMatch}</span>}>
          <Button type="submit" block arrow>{t.verify.review}</Button>
        </ActionBar>
      </form>
    </AppScreen>
  )
}
