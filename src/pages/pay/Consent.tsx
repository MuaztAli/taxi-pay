import { useMemo, useState } from 'react'
import { useT } from '../../i18n'
import { navigate, Redirect } from '../../lib/router'
import { allDrivers, upsertTransaction, useAppState } from '../../lib/store'
import { senderWallet, setDraft, transactionFromDraft, useDraft } from '../../lib/paymentFlow'
import { continueGrant } from '../../lib/openPayments'
import { ConsentView } from './views'

/**
 * The interactive GNAP step. In production the passenger is redirected to
 * their own wallet's consent page; here that page is simulated, and styled as
 * the wallet's, not TaxiPay's, so the hand-off is unmistakable.
 */
export function ConsentPage({ driverId }: { driverId: string }) {
  const t = useT()
  const state = useAppState()
  const driver = useMemo(() => allDrivers(state).find((d) => d.id === driverId), [state, driverId])
  const draft = useDraft()
  const [busy, setBusy] = useState(false)

  if (!draft?.grant || !draft.quote || !driver) return <Redirect to={`/pay/${driverId}`} />

  const approve = () => {
    setBusy(true)
    const token = continueGrant(draft.grant!, true)
    setDraft({ ...draft, token })
    setTimeout(() => navigate(`/pay/${driverId}/processing`, { replace: true }), 700)
  }

  const decline = () => {
    const tx = transactionFromDraft(draft, driver, 'cancelled')
    upsertTransaction(tx)
    setDraft({ ...draft, txId: tx.id })
    navigate(`/pay/result/${tx.id}`, { replace: true })
  }

  return (
    <div className="consent-screen">
      <main id="main" className="consent-screen__col">
        <h1 className="sr-only">{t.consent.request}</h1>
        <ConsentView walletLabel={senderWallet(draft.walletId).label} debitMinor={draft.quote.debitAmount.value} driver={driver} onApprove={approve} onDecline={decline} busy={busy} />
      </main>
    </div>
  )
}
