/**
 * Presentational payment views, shared by the live passenger app and the
 * landing page's product shots so the two can never drift apart.
 */
import type { ReactNode } from 'react'
import { fmt, useT } from '../../i18n'
import { displayWalletAddress, initials, shortName, type Driver, type SenderWallet } from '../../lib/domain'
import { formatEtb, formatValue } from '../../lib/money'
import { Icon } from '../../components/Icon'
import { Avatar, ExampleTag, Plate, SimulatedTag } from '../../components/ui'

export function DriverCard({ driver, compact }: { driver: Driver; compact?: boolean }) {
  const t = useT()
  return (
    <section className={`driver-card${compact ? ' driver-card--compact' : ''}`} aria-label={driver.name}>
      <div className="driver-card__top">
        <Avatar text={initials(driver.name)} size={compact ? 40 : 52} />
        <div className="driver-card__who">
          <p className="driver-card__name">{driver.name}</p>
          <p className="driver-card__meta">
            <Icon name={driver.vehicle} size={16} />
            {driver.vehicle === 'minibus' ? t.common.minibus : t.common.bajaj}
          </p>
          {driver.route && !compact && <p className="driver-card__route">{driver.route}</p>}
        </div>
        {driver.example && <ExampleTag />}
      </div>
      <div className="driver-card__plate">
        <span className="driver-card__plate-label">{t.common.plate}</span>
        <Plate plate={driver.plate} size={compact ? 'm' : 'l'} />
      </div>
      {!compact && (
        <p className="driver-card__wallet">
          <span className="sr-only">{t.common.walletAddress}: </span>
          <Icon name="wallet" size={14} />
          <span className="mono">{displayWalletAddress(driver.walletAddress)}</span>
        </p>
      )}
    </section>
  )
}

export function Breakdown({ receiveMinor, feeMinor, debitMinor, feeExample = true }: { receiveMinor: number; feeMinor: number; debitMinor: number; feeExample?: boolean }) {
  const t = useT()
  return (
    <dl className="breakdown">
      <div><dt>{t.review.driverGets}</dt><dd className="num">{formatEtb(receiveMinor)}</dd></div>
      <div><dt>{feeExample ? t.review.feeExample : t.review.fee}</dt><dd className="num">{feeMinor ? formatEtb(feeMinor) : t.review.noFee}</dd></div>
      <div className="breakdown__total"><dt>{t.review.youPay}</dt><dd className="num">{formatEtb(debitMinor)}</dd></div>
    </dl>
  )
}

export function AmountHero({ minor, caption, size = 'l' }: { minor: number; caption?: ReactNode; size?: 'l' | 'm' }) {
  return (
    <div className={`amount amount--${size}`}>
      <p className="amount__value num"><span className="amount__cur">ETB</span>{formatValue(minor)}</p>
      {caption && <p className="amount__caption">{caption}</p>}
    </div>
  )
}

export function WalletOption({ wallet, selected, feeMinor, onSelect, name }: { wallet: SenderWallet; selected: boolean; feeMinor: number; onSelect?: () => void; name: string }) {
  const t = useT()
  return (
    <label className={`wallet-opt${selected ? ' is-on' : ''}`}>
      <input type="radio" name={name} checked={selected} onChange={() => onSelect?.()} />
      <span className={`wallet-glyph wallet-glyph--${wallet.id}`} aria-hidden="true">{wallet.label.slice(-1)}</span>
      <span className="wallet-opt__text">
        <span className="wallet-opt__name">{wallet.label} <ExampleTag /></span>
        <span className="wallet-opt__meta">{fmt(t.review.balance, { amount: formatEtb(wallet.exampleBalanceMinor) })}</span>
      </span>
      <span className="wallet-opt__fee">{feeMinor ? `+${formatEtb(feeMinor)}` : t.review.noFee}</span>
      <span className="wallet-opt__radio" aria-hidden="true" />
    </label>
  )
}

/** The wallet provider's own approval screen (deliberately not TaxiPay-branded). */
export function ConsentView({ walletLabel, debitMinor, driver, onApprove, onDecline, busy }: {
  walletLabel: string; debitMinor: number; driver: Driver; onApprove?: () => void; onDecline?: () => void; busy?: boolean
}) {
  const t = useT()
  return (
    <div className="consent">
      <header className="consent__head">
        <span className="wallet-glyph wallet-glyph--wallet-a" aria-hidden="true">{walletLabel.slice(-1)}</span>
        <span>{fmt(t.consent.provider, { wallet: walletLabel })}</span>
        <Icon name="lock" size={15} />
      </header>
      <div className="consent__body">
        <p className="consent__req">{t.consent.request}</p>
        <p className="consent__amount num">{fmt(t.consent.upTo, { amount: formatEtb(debitMinor) })}</p>
        <p className="consent__to">{fmt(t.consent.to, { name: driver.name })}</p>
        <p className="consent__addr mono">{displayWalletAddress(driver.walletAddress)}</p>
        <p className="consent__once"><Icon name="shield" size={16} />{t.consent.once}</p>
      </div>
      <div className="consent__actions">
        <button type="button" className="consent__approve" onClick={onApprove} disabled={busy}>
          <Icon name="fingerprint" size={22} />{busy ? t.consent.returning : t.consent.approve}
        </button>
        <button type="button" className="consent__decline" onClick={onDecline} disabled={busy}>{t.consent.decline}</button>
        <p className="consent__note"><SimulatedTag /> {t.consent.note}</p>
      </div>
    </div>
  )
}

export function ReceiptHead({ minor, driver }: { minor: number; driver: Pick<Driver, 'name'> }) {
  const t = useT()
  return (
    <div className="receipt-head">
      <span className="receipt-head__icon"><Icon name="check" size={30} strokeWidth={2.4} /></span>
      <p className="receipt-head__label">{t.result.paid} <SimulatedTag /></p>
      <AmountHero minor={minor} caption={fmt(t.result.paidTo, { name: shortName(driver.name) })} />
    </div>
  )
}
