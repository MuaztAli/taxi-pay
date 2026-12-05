import { useEffect, useMemo, useRef, useState } from 'react'
import { fmt, useT } from '../../i18n'
import { formatEtb, parseEtb } from '../../lib/money'
import { payLink } from '../../lib/qr'
import { Redirect } from '../../lib/router'
import { currentDriver, transactionsFor, useAppState } from '../../lib/store'
import { AppBar, AppScreen } from '../../components/chrome'
import { Icon } from '../../components/Icon'
import { QRCode } from '../../components/QRCode'
import { Mark } from '../../components/Brand'
import { Button, ExampleTag, Plate, SimulatedTag } from '../../components/ui'

const origin = () => `${window.location.origin}${window.location.pathname.replace(/\/$/, '')}`

/** The driver's phone, held up to the passenger. Optionally carries the agreed fare. */
export function QrPage() {
  const t = useT()
  const state = useAppState()
  const driver = currentDriver(state)
  const [fareRaw, setFareRaw] = useState('')
  const [fare, setFare] = useState<number | null>(null)
  const [setAt, setSetAt] = useState(0)
  const txs = useMemo(() => (driver ? transactionsFor(state, driver.id) : []), [state, driver])
  const paid = fare ? txs.find((x) => x.createdAt >= setAt && x.receiveMinor === fare && x.status === 'completed') : undefined
  const live = useRef<HTMLParagraphElement>(null)

  useEffect(() => { if (paid) live.current?.focus() }, [paid])

  if (!driver) return <Redirect to="/driver" />
  const link = payLink(driver, origin(), fare ?? undefined)

  const applyFare = () => {
    const m = parseEtb(fareRaw)
    if (m && m >= 100) { setFare(m); setSetAt(Date.now()) }
  }

  return (
    <AppScreen tone="night">
      <AppBar tone="light" back="/driver" title={t.qr.title} />
      <div className="screen on-dark qr-screen">
        <div className="screen__body">
          <div className={`qr-card${paid ? ' qr-card--paid' : ''}`}>
            <div className="qr-card__head">
              <span className="qr-card__brand"><Mark size={22} /> TaxiPay</span>
              {driver.example ? <ExampleTag /> : <SimulatedTag />}
            </div>
            {paid ? (
              <div className="qr-card__paid">
                <span className="receipt-head__icon"><Icon name="check" size={34} strokeWidth={2.4} /></span>
                <p ref={live} tabIndex={-1} className="qr-card__paid-text" role="status">{fmt(t.qr.receivedLive, { amount: formatEtb(paid.receiveMinor) })}</p>
                <SimulatedTag />
              </div>
            ) : (
              <QRCode value={link} label={`${t.qr.lead} ${driver.name}, ${driver.plate}`} size={280} className="qr-card__code" />
            )}
            <div className="qr-card__who">
              <p className="qr-card__name">{driver.name}</p>
              <Plate plate={driver.plate} size="m" />
            </div>
            {fare && !paid ? <p className="qr-card__fare" role="status"><span className="pulse pulse--s" aria-hidden="true" />{fmt(t.qr.waiting, { amount: formatEtb(fare) })}</p> : null}
            <p className="qr-card__code-text">{t.qr.orType} <strong className="mono">{driver.code}</strong></p>
          </div>

          <div className="qr-fare">
            {fare ? (
              <Button variant="ghost" size="m" icon="x" onClick={() => { setFare(null); setFareRaw('') }}>{t.qr.clearFare}</Button>
            ) : (
              <>
                <label htmlFor="drv-fare" className="scan__label">{t.qr.setFare}</label>
                <div className="scan__row">
                  <div className="fare-mini"><span aria-hidden="true">ETB</span><input id="drv-fare" inputMode="decimal" placeholder="15" value={fareRaw} onChange={(e) => setFareRaw(e.target.value.replace(/[^\d.]/g, ''))} aria-describedby="drv-fare-hint" /></div>
                  <Button variant="light" size="m" onClick={applyFare} disabled={!parseEtb(fareRaw)}>{t.qr.setFare}</Button>
                </div>
                <p id="drv-fare-hint" className="t-small on-dark-muted">{t.qr.fareOptional}</p>
              </>
            )}
          </div>
          <Button variant="secondary" block icon="print" to="/driver/sticker">{t.qr.printSticker}</Button>
        </div>
      </div>
    </AppScreen>
  )
}
