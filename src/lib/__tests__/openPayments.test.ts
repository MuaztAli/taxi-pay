import { describe, expect, it } from 'vitest'
import { EXAMPLE_DRIVERS, SENDER_WALLETS } from '../domain'
import { etb } from '../money'
import {
  QUOTE_TTL_MS, checkStatus, continueGrant, createIncomingPayment, createOutgoingPayment, createQuote,
  requestGrant, resolveWalletAddress, settle, OpenPaymentsError,
} from '../openPayments'

const driver = EXAMPLE_DRIVERS[0]
const [walletA, walletB] = SENDER_WALLETS
const setup = (sender = walletA, fare = 1500, now = 1_000_000) => {
  const wallet = resolveWalletAddress(driver.walletAddress, EXAMPLE_DRIVERS)
  const incoming = createIncomingPayment(wallet, etb(fare), now)
  const quote = createQuote(sender, incoming, now)
  return { wallet, incoming, quote }
}

describe('simulated Open Payments', () => {
  it('resolves wallet addresses from a payment pointer or URL', () => {
    expect(resolveWalletAddress('$wallet.example/taxi-0142', EXAMPLE_DRIVERS).publicName).toBe(driver.name)
    expect(() => resolveWalletAddress('$wallet.example/nobody', EXAMPLE_DRIVERS)).toThrow(OpenPaymentsError)
  })
  it('rejects non-positive incoming amounts', () => {
    const { wallet } = setup()
    expect(() => createIncomingPayment(wallet, etb(0))).toThrow(/positive/)
  })
  it('quotes fixed-receive: the driver gets the fare, any fee goes on the debit', () => {
    expect(setup(walletA).quote.debitAmount.value).toBe(1500)
    const { quote } = setup(walletB)
    expect(quote.receiveAmount.value).toBe(1500)
    expect(quote.debitAmount.value).toBe(1515)
  })
  it('grants exactly one payment capped at the quoted debit', () => {
    const { quote } = setup(walletB)
    const grant = requestGrant(quote)
    expect(grant.limits.debitAmount.value).toBe(1515)
    const token = continueGrant(grant, true)
    expect(token.singleUse).toBe(true)
    expect(createOutgoingPayment(quote, token, 1_000_001).debitAmount.value).toBe(1515)
  })
  it('refuses a payment larger than the grant or to another receiver', () => {
    const { quote } = setup()
    const token = continueGrant(requestGrant(quote), true)
    expect(() => createOutgoingPayment({ ...quote, debitAmount: etb(9999) }, token, 1_000_001)).toThrow(/exceeds/)
    expect(() => createOutgoingPayment({ ...quote, receiver: 'elsewhere' }, token, 1_000_001)).toThrow(/exceeds/)
  })
  it('refuses an expired quote', () => {
    const { quote } = setup()
    const token = continueGrant(requestGrant(quote), true)
    expect(() => createOutgoingPayment(quote, token, 1_000_000 + QUOTE_TTL_MS + 1)).toThrow(/expired/)
  })
  it('a declined consent never yields a token', () => {
    const { quote } = setup()
    expect(() => continueGrant(requestGrant(quote), false)).toThrow(/declined/)
  })
  it('an uncertain settlement is checked, not retried', () => {
    expect(settle('success')).toBe('completed')
    expect(settle('declined')).toBe('failed')
    expect(settle('timeout')).toBe('uncertain')
    expect(checkStatus('uncertain')).toBe('completed')
    expect(checkStatus('failed')).toBe('failed')
  })
})
