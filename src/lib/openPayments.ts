/**
 * A faithful *simulation* of the Open Payments resources TaxiPay would use.
 *
 * Nothing here talks to a network, moves money or holds credentials. Each
 * function mirrors one protocol call so the prototype's UI, tests and pitch can
 * point at exactly where the real integration slots in:
 *
 *   GET  wallet address            → resolveWalletAddress
 *   POST incoming-payments         → createIncomingPayment   (driver's resource server)
 *   POST quotes                    → createQuote             (passenger's resource server)
 *   POST grant (interactive, GNAP) → requestGrant / continueGrant
 *   POST outgoing-payments         → createOutgoingPayment
 *   ILP settlement + webhook       → settle / checkStatus
 */
import { etb, feeFor, type Amount } from './money'
import { normaliseWalletAddress, type Driver, type SenderWallet } from './domain'

export type WalletAddressDoc = {
  id: string
  publicName: string
  assetCode: 'ETB'
  assetScale: 2
  authServer: string
  resourceServer: string
}

export type IncomingPayment = { id: string; walletAddress: string; incomingAmount: Amount; completed: boolean; expiresAt: number }
export type Quote = { id: string; walletAddress: string; receiver: string; debitAmount: Amount; receiveAmount: Amount; expiresAt: number }
export type PendingGrant = { id: string; limits: { debitAmount: Amount; receiver: string }; interact: { redirect: string } }
export type AccessToken = { value: string; limits: PendingGrant['limits']; singleUse: true }
export type OutgoingPayment = { id: string; quoteId: string; debitAmount: Amount; receiveAmount: Amount; failed: boolean }

/** How the simulated network behaves for this payment (a demo control). */
export type Outcome = 'success' | 'declined' | 'timeout'
export type Settlement = 'completed' | 'failed' | 'uncertain'

export type OpenPaymentsErrorCode = 'unknown_wallet' | 'quote_expired' | 'limit_exceeded' | 'grant_rejected' | 'invalid_amount'
export class OpenPaymentsError extends Error {
  readonly code: OpenPaymentsErrorCode
  constructor(code: OpenPaymentsErrorCode, message: string) {
    super(message)
    this.code = code
    this.name = 'OpenPaymentsError'
  }
}

export const QUOTE_TTL_MS = 5 * 60 * 1000
const INCOMING_TTL_MS = 10 * 60 * 1000

let seq = 0
const rid = (kind: string) => `${kind}_${Date.now().toString(36)}${(++seq).toString(36).padStart(3, '0')}`

export function resolveWalletAddress(input: string, drivers: Driver[]): WalletAddressDoc {
  const url = normaliseWalletAddress(input) || (input.startsWith('$') ? `https://${input.slice(1)}` : input)
  const driver = url ? drivers.find((d) => (normaliseWalletAddress(d.walletAddress) || d.walletAddress) === url || d.walletAddress === input) : undefined
  if (!url) throw new OpenPaymentsError('unknown_wallet', `No wallet address document at ${input}`)
  if (!driver) {
    const origin = (() => { try { return new URL(url).origin } catch { return 'https://ilp.interledger-test.dev' } })()
    return { id: url, publicName: 'TaxiPay Driver', assetCode: 'ETB', assetScale: 2, authServer: `${origin}/auth`, resourceServer: origin }
  }
  const origin = new URL(url).origin
  return { id: url, publicName: driver.name, assetCode: 'ETB', assetScale: 2, authServer: `${origin}/auth`, resourceServer: `${origin}/op` }
}

export function createIncomingPayment(wallet: WalletAddressDoc, amount: Amount, now = Date.now()): IncomingPayment {
  if (!Number.isInteger(amount.value) || amount.value <= 0) throw new OpenPaymentsError('invalid_amount', 'Amount must be positive')
  return { id: `${wallet.resourceServer}/incoming-payments/${rid('ip')}`, walletAddress: wallet.id, incomingAmount: amount, completed: false, expiresAt: now + INCOMING_TTL_MS }
}

/** A fixed-receive quote: the driver gets exactly the fare; any fee is added to the passenger's debit. */
export function createQuote(sender: SenderWallet, incoming: IncomingPayment, now = Date.now()): Quote {
  const receive = incoming.incomingAmount.value
  return {
    id: `${new URL(sender.address).origin}/op/quotes/${rid('q')}`,
    walletAddress: sender.address,
    receiver: incoming.id,
    receiveAmount: etb(receive),
    debitAmount: etb(receive + feeFor(receive, sender.feeBasisPoints)),
    expiresAt: now + QUOTE_TTL_MS,
  }
}

/** Interactive GNAP grant for ONE outgoing payment, capped at the quoted debit. */
export function requestGrant(quote: Quote): PendingGrant {
  return {
    id: rid('grant'),
    limits: { debitAmount: quote.debitAmount, receiver: quote.receiver },
    interact: { redirect: `${new URL(quote.walletAddress).origin}/consent/${rid('i')}` },
  }
}

export function continueGrant(grant: PendingGrant, approved: boolean): AccessToken {
  if (!approved) throw new OpenPaymentsError('grant_rejected', 'The passenger declined')
  return { value: rid('tok'), limits: grant.limits, singleUse: true }
}

export function createOutgoingPayment(quote: Quote, token: AccessToken, now = Date.now()): OutgoingPayment {
  if (now > quote.expiresAt) throw new OpenPaymentsError('quote_expired', 'Quote expired')
  if (quote.debitAmount.value > token.limits.debitAmount.value || quote.receiver !== token.limits.receiver) {
    throw new OpenPaymentsError('limit_exceeded', 'Outgoing payment exceeds the grant')
  }
  return { id: rid('op'), quoteId: quote.id, debitAmount: quote.debitAmount, receiveAmount: quote.receiveAmount, failed: false }
}

/** Interledger settlement between the two providers, as the demo control dictates. */
export function settle(outcome: Outcome): Settlement {
  if (outcome === 'declined') return 'failed'
  if (outcome === 'timeout') return 'uncertain' // the webhook never arrived
  return 'completed'
}

/**
 * When the result is uncertain we ask the resource server before anyone may
 * retry. In the simulated timeout the money did arrive, which is exactly the
 * case where a blind retry would charge the passenger twice.
 */
export function checkStatus(settlement: Settlement): Exclude<Settlement, 'uncertain'> {
  return settlement === 'uncertain' ? 'completed' : settlement
}
