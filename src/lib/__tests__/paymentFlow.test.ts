import { describe, expect, it, vi } from 'vitest'
import { EXAMPLE_DRIVERS } from '../domain'
import { QUOTE_TTL_MS, type Outcome } from '../openPayments'
import { PROCESS_STEPS, prepareQuote, runPayment, startConsent, transactionFromDraft, type Draft } from '../paymentFlow'

const NOW = 5_000_000
const ready = (outcome: Outcome = 'success', walletId: Draft['walletId'] = 'wallet-a') =>
  startConsent(prepareQuote({ driverId: 'taxi-0142', fareMinor: 1500, walletId, outcome }, EXAMPLE_DRIVERS, NOW))
const deps = (now = NOW + 1000) => ({ wait: async () => {}, onStep: vi.fn(), onUncertain: vi.fn(), now: () => now })

describe('payment flow', () => {
  it('completes a successful payment and walks every step', async () => {
    const d = deps()
    expect(await runPayment(ready(), d)).toEqual({ status: 'completed', checkedAfterUncertain: false })
    expect(d.onStep).toHaveBeenLastCalledWith(PROCESS_STEPS.length - 1)
    expect(d.onUncertain).not.toHaveBeenCalled()
  })
  it('reports a declined payment as failed, never as paid', async () => {
    expect(await runPayment(ready('declined'), deps())).toEqual({ status: 'failed', reason: 'declined' })
  })
  it('checks status after a timeout instead of reporting failure', async () => {
    const d = deps()
    expect(await runPayment(ready('timeout'), d)).toEqual({ status: 'completed', checkedAfterUncertain: true })
    expect(d.onUncertain).toHaveBeenCalledOnce()
  })
  it('fails an expired quote without settling', async () => {
    expect(await runPayment(ready(), deps(NOW + QUOTE_TTL_MS + 1))).toEqual({ status: 'failed', reason: 'expired' })
  })
  it('refuses to run without a quote and grant', async () => {
    await expect(runPayment({ driverId: 'taxi-0142', fareMinor: 1500, walletId: 'wallet-a', outcome: 'success' }, deps())).rejects.toThrow()
  })
  it('records transactions as simulated with the fee split out', () => {
    const tx = transactionFromDraft(ready('success', 'wallet-b'), EXAMPLE_DRIVERS[0], 'completed', '00000000-0000-0000-0000-000000000001')
    expect(tx).toMatchObject({ id: '00000000-0000-0000-0000-000000000001', simulated: true, receiveMinor: 1500, feeMinor: 15, debitMinor: 1515, senderWallet: 'Wallet B' })
    expect(tx.ref).toMatch(/^TP-SIM-\d{4}$/)
  })
})
