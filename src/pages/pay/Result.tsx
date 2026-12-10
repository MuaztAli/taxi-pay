import { useEffect, useRef, useMemo, useState } from 'react'
import { fmt, locale, useLang, useT } from '../../i18n'
import { displayWalletAddress, shortName } from '../../lib/domain'
import { formatEtb } from '../../lib/money'
import { allDrivers, useAppState } from '../../lib/store'
import { setDraft, useDraft } from '../../lib/paymentFlow'
import { ActionBar, AppBar, AppScreen, toast } from '../../components/chrome'
import { Icon } from '../../components/Icon'
import { Button, Plate, SimulatedTag, StatusBadge } from '../../components/ui'
import { NotFound } from '../NotFound'
import { Breakdown, ReceiptHead } from './views'

export function ResultPage({ txId }: { txId: string }) {
  const t = useT()
  const lang = useLang()
  const state = useAppState()
  const draft = useDraft()
  const tx = state.transactions.find((x) => x.id === txId)
  const driver = useMemo(() => (tx ? allDrivers(state).find((d) => d.id === tx.driverId) : undefined), [state, tx])
  const [copied, setCopied] = useState(false)
  if (!tx) return <NotFound />

  const time = (() => {
    try {
      return new Intl.DateTimeFormat(locale(lang), { dateStyle: 'medium', timeStyle: 'short' }).format(tx.createdAt || Date.now());
    } catch {
      return new Date(tx.createdAt || Date.now()).toLocaleString();
    }
  })()
  const sameDraft = draft?.txId === tx.id ? draft : null

  const share = async () => {
    const text = `TaxiPay receipt (${t.common.simulated}) · ${formatEtb(tx.receiveMinor)} → ${tx.driverName} (${tx.plate}) · ${tx.ref}`
    try {
      if (navigator.share) await navigator.share({ title: 'TaxiPay', text })
      else {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        toast(t.common.copied, 'success')
      }
    } catch {
      /* the person closed the share sheet */
    }
  }

  const announcedRef = useRef<string | null>(null)
  useEffect(() => {
    if (!tx || tx.status !== 'completed' || announcedRef.current === tx.id) return
    announcedRef.current = tx.id
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const etb = (tx.receiveMinor / 100).toFixed(2)
        const targetName = shortName(tx.driverName)
        const msg = lang === 'om'
          ? `Kaffaltiin birrii ${etb} gara ${targetName} ergameera.`
          : lang === 'am'
            ? `ወደ ${targetName} የ${etb} ብር ክፍያ ተልኳል።`
            : `Payment sent to ${targetName}: ${etb} birr.`
        const utter = new SpeechSynthesisUtterance(msg)
        utter.lang = lang === 'am' ? 'am-ET' : lang === 'om' ? 'om-ET' : 'en-US'
        utter.rate = 0.98
        window.speechSynthesis.speak(utter)
      }
    } catch {}
  }, [tx, lang])

  const retry = () => {
    if (sameDraft) setDraft({ ...sameDraft, quote: undefined, grant: undefined, token: undefined, txId: undefined, outcome: 'success' })
  }

  if (tx.status === 'failed' || tx.status === 'cancelled') {
    const failed = tx.status === 'failed'
    return (
      <AppScreen>
        <AppBar title={t.result.receipt} />
        <div className="screen">
          <div className="screen__body">
            <div className={`outcome outcome--${tx.status}`}>
              <span className="outcome__icon"><Icon name={failed ? 'alert' : 'x'} size={28} strokeWidth={2.2} /></span>
              <h1 className="display t-d3">{failed ? t.result.failedTitle : t.result.cancelledTitle}</h1>
              <p className="outcome__text">{failed ? (tx.failureReason === 'expired' ? t.result.expiredReason : t.result.declined) : t.result.cancelled}</p>
              <div className="row gap-8"><StatusBadge status={tx.status} /><SimulatedTag /></div>
            </div>
            <dl className="facts">
              <div><dt>{t.common.plate}</dt><dd><Plate plate={tx.plate} size="s" /></dd></div>
              <div><dt>{t.verify.fare}</dt><dd className="num">{formatEtb(tx.receiveMinor)}</dd></div>
              <div><dt>{t.result.ref}</dt><dd className="mono">{tx.ref}</dd></div>
            </dl>
            <p className="cash-note"><Icon name="cash" size={18} />{t.common.cashWelcome}</p>
          </div>
          <ActionBar>
            {driver && <Button block arrow to={`/pay/${driver.id}/review`} onClick={retry}>{t.result.tryAgain}</Button>}
            <Button block variant="secondary" to="/">{t.result.payCash}</Button>
          </ActionBar>
        </div>
      </AppScreen>
    )
  }

  if (tx.status === 'pending') {
    return (
      <AppScreen>
        <AppBar title={t.result.receipt} />
        <div className="screen"><div className="screen__body"><div className="outcome outcome--pending"><StatusBadge status="pending" /><SimulatedTag /></div></div></div>
      </AppScreen>
    )
  }

  return (
    <AppScreen tone="paper">
      <AppBar title={t.result.receipt} right={<button type="button" className="icon-btn" onClick={share} aria-label={t.result.share}><Icon name={copied ? 'check' : 'share'} /></button>} />
      <div className="screen">
        <div className="screen__body">
          <ReceiptHead minor={tx.receiveMinor} driver={{ name: tx.driverName }} />
          <p className="sim-banner"><SimulatedTag size="m" /> {t.common.simulatedNote}</p>
          {tx.failureReason === 'timeout' && <p className="processing__note"><Icon name="shield" size={16} />{t.result.checked}</p>}
          <section className="receipt" aria-label={t.result.receipt}>
            <dl className="facts">
              <div><dt>{t.common.plate}</dt><dd><Plate plate={tx.plate} size="s" /></dd></div>
              <div><dt>{t.result.to}</dt><dd>{shortName(tx.driverName)}</dd></div>
              <div><dt>{t.result.from}</dt><dd>{tx.senderWallet}</dd></div>
              <div><dt>{t.result.date}</dt><dd>{time}</dd></div>
              <div><dt>{t.result.ref}</dt><dd className="mono">{tx.ref}</dd></div>
            </dl>
            <Breakdown receiveMinor={tx.receiveMinor} feeMinor={tx.feeMinor} debitMinor={tx.debitMinor} />
          <p style={{ marginTop: '8px', fontSize: '12px', color: '#047857', fontWeight: 600 }}>
            ✓ SMS Receipt Queued (Driver{typeof window !== 'undefined' && localStorage.getItem('taxipay_payer_phone') ? ' & Passenger' : ''})
          </p>
          </section>
          <div style={{ marginTop: "12px", padding: "10px 12px", borderRadius: "12px", background: "rgba(15, 23, 42, 0.04)", fontSize: "12px", lineHeight: 1.45 }}>
            <strong>Open Payments Non-Custodial Settlement:</strong> Direct Wallet A → Wallet B grant over Interledger. TaxiPay held <strong>ETB 0.00</strong>.
          </div>
          {sameDraft?.quote && (
            <details className="tech">
              <summary>{t.result.technical}</summary>
              <dl>
                <div><dt>walletAddress</dt><dd className="mono">{driver ? displayWalletAddress(driver.walletAddress) : '—'}</dd></div>
                <div><dt>incomingPayment</dt><dd className="mono">{sameDraft.incoming?.id}</dd></div>
                <div><dt>quote</dt><dd className="mono">{sameDraft?.quote?.id ?? tx.ref}</dd></div>
                <div><dt>grant.limits.debitAmount</dt><dd className="mono">{fmt('{v} ETB (scale 2)', { v: sameDraft?.quote?.debitAmount?.value ?? (tx.debitMinor / 100).toFixed(2) })}</dd></div>
                <div><dt>settlement</dt><dd className="mono">Interledger (simulated)</dd></div>
              </dl>
            </details>
          )}
        </div>
        <ActionBar>
          <Button block variant="primary" onClick={() => window.location.replace("#/")}>{t.common.done}</Button>
          <Button block variant="secondary" to="/pay" icon="scan">{t.result.newPayment}</Button>
        </ActionBar>
      </div>
    </AppScreen>
  )
}
