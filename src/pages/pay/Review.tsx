import { getWalletBalances, resetWalletBalances } from '../../lib/paymentFlow'
import { useEffect, useMemo, useState } from 'react'
import { fmt, useT } from '../../i18n'
import { SENDER_WALLETS, shortName } from '../../lib/domain'
import { feeFor } from '../../lib/money'
import { navigate, Redirect } from '../../lib/router'
import { allDrivers, useAppState } from '../../lib/store'
import { prepareQuote, senderWallet, setDraft, startConsent, useDraft, type Draft } from '../../lib/paymentFlow'
import type { Outcome } from '../../lib/openPayments'
import { ActionBar, AppBar, AppScreen } from '../../components/chrome'
import { Icon } from '../../components/Icon'
import { Button, Plate, SimulatedTag } from '../../components/ui'
import { AmountHero, Breakdown, WalletOption } from './views'

function useCountdown(until?: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const left = until ? Math.max(0, until - now) : 0
  const m = Math.floor(left / 60000)
  const s = Math.floor((left % 60000) / 1000)
  return { left, label: `${m}:${s.toString().padStart(2, '0')}` }
}

export function ReviewPage({ driverId }: { driverId: string }) {
  const [balances, setBalances] = useState(() => walletBalances)
  const t = useT()
  const state = useAppState()
  const walletBalances = getWalletBalances(state.transactions)
  const drivers = useMemo(() => allDrivers(state), [state])
  const driver = drivers.find((d) => d.id === driverId)
  const draft = useDraft()

  // Quote on arrival and whenever the wallet changes.
  useEffect(() => {
    if (draft && driver && draft.driverId === driver.id && !draft.quote) setDraft(prepareQuote(draft, drivers))
  }, [draft, driver, drivers])

  const { left, label } = useCountdown(draft?.quote?.expiresAt)

  if (!draft || !driver || draft.driverId !== driverId) return <Redirect to={`/pay/${driverId}`} />

  const update = (patch: Partial<Draft>, requote = false) => {
    const next = { ...draft, ...patch }
    setDraft(requote ? prepareQuote(next, drivers) : next)
  }
  const wallet = senderWallet(draft.walletId)
  const q = draft.quote
  const expired = !!q && left === 0

  const proceed = () => {
    if (!q || expired) return
    setDraft(startConsent(draft))
    navigate(`/pay/${driver.id}/consent`, { replace: true })
  }

  return (
    <AppScreen>
      <AppBar back={`/pay/${driver.id}`} title={t.review.title} />
      <div className="screen">
        <div className="screen__body">
          <div className="review-head">
            {q && <AmountHero minor={q.debitAmount.value} caption={<>{t.review.youPay}</>} />}
            <p className="review-head__to">
              {fmt(t.result.paidTo, { name: shortName(driver.name) })} <Plate plate={driver.plate} size="s" />
            </p>
          </div>

          <fieldset className="group">
            <legend className="group__title">{t.review.payWith}</legend>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', marginBottom: '8px', color: '#94a3b8' }}>
          <span>{senderWallet(draft.walletId).label} balance: <strong style={{ color: '#10b981' }}>ETB {((balances[draft.walletId] ?? 20000) / 100).toFixed(2)}</strong></span>
          <button
            type="button"
            onClick={() => setBalances(resetWalletBalances())}
            style={{ background: 'transparent', border: '1px solid rgba(148,163,184,0.35)', color: '#cbd5e1', borderRadius: '8px', padding: '2px 8px', fontSize: '11px', cursor: 'pointer' }}
          >
            Reset ETB 200
          </button>
        </div>
        <div className="wallet-list">
              {SENDER_WALLETS.map((w) => (
                <WalletOption
                  key={w.id}
                  name="wallet"
                  wallet={w}
                  selected={w.id === draft.walletId}
                  feeMinor={feeFor(draft.fareMinor, w.feeBasisPoints)}
                  onSelect={() => update({ walletId: w.id }, true)}
                />
              ))}
            </div>
          </fieldset>

          {q && (
            <section className="group" aria-live="polite">
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", margin: "0 0 12px" }}>
        {[
          { label: `10 ETB · ${t.common.bajaj}`, minor: 1000 },
          { label: "15 ETB · JIT–Mercato", minor: 1500 },
          { label: "20 ETB · Kochi–Ajip", minor: 2000 },
          { label: "25 ETB · Saris–Hospital", minor: 2500 },
        ].map((p) => (
          <button
            key={p.minor}
            type="button"
            onClick={() => update({ amountMinor: p.minor } as never)}
            style={{
              padding: "6px 12px",
              borderRadius: "999px",
              border: "1px solid rgba(15, 23, 42, 0.16)",
              background: "rgba(255, 255, 255, 0.9)",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      <Breakdown receiveMinor={q.receiveAmount.value} feeMinor={q.debitAmount.value - q.receiveAmount.value} debitMinor={q.debitAmount.value} />
              <p className={`quote-timer${expired ? ' is-expired' : ''}`}>
                <Icon name="clock" size={15} />
                {expired ? t.review.expired : <>{fmt(t.review.quoteFrom, { wallet: wallet.label })} · {fmt(t.review.expiresIn, { time: label })}</>}
                {expired && <button type="button" className="text-link" onClick={() => update({}, true)}>{t.review.requote}</button>}
              </p>
            </section>
          )}

          <details className="demo">
            <summary><Icon name="bolt" size={15} />{t.review.demo}</summary>
            <fieldset className="demo__body">
              <legend className="t-small muted">{t.review.demoOutcome}</legend>
              {([['success', t.review.outcomeSuccess], ['declined', t.review.outcomeDeclined], ['timeout', t.review.outcomeTimeout]] as [Outcome, string][]).map(([v, l]) => (
                <label key={v} className="demo__opt">
                  <input type="radio" name="outcome" checked={draft.outcome === v} onChange={() => update({ outcome: v })} />
                  {l}
                </label>
              ))}
            </fieldset>
          </details>
        </div>
        
        
        <ActionBar note={<><SimulatedTag /> <span className="muted">{fmt(t.review.handoff, { wallet: wallet.label })}</span></>}>
          <Button block arrow onClick={proceed} disabled={!q || expired}>{fmt(t.review.continueTo, { wallet: wallet.label })}</Button>
        </ActionBar>
      </div>
    </AppScreen>
  )
}
