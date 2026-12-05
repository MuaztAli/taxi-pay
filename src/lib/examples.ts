import type { Driver, Transaction } from './domain'

/**
 * Example history for the built-in example drivers. Clearly marked
 * `example: true` and labelled "Example data" wherever it shows.
 */
const plan: { minsAgo: number; fare: number; fee: number; wallet: string; status: Transaction['status']; reason?: Transaction['failureReason'] }[] = [
  { minsAgo: 6, fare: 1500, fee: 0, wallet: 'Wallet A', status: 'completed' },
  { minsAgo: 19, fare: 1500, fee: 15, wallet: 'Wallet B', status: 'completed' },
  { minsAgo: 34, fare: 2000, fee: 0, wallet: 'Wallet A', status: 'failed', reason: 'declined' },
  { minsAgo: 48, fare: 1500, fee: 0, wallet: 'Wallet A', status: 'completed' },
  { minsAgo: 71, fare: 2500, fee: 25, wallet: 'Wallet B', status: 'cancelled' },
  { minsAgo: 96, fare: 1500, fee: 0, wallet: 'Wallet A', status: 'completed' },
  { minsAgo: 130, fare: 3000, fee: 0, wallet: 'Wallet A', status: 'completed' },
  { minsAgo: 1500, fare: 1500, fee: 15, wallet: 'Wallet B', status: 'completed' },
  { minsAgo: 1560, fare: 2000, fee: 0, wallet: 'Wallet A', status: 'completed' },
]

export function exampleHistory(driver: Driver, now = Date.now()): Transaction[] {
  return plan.map((p, i) => ({
    id: `example-${driver.id}-${i}`,
    ref: `TP-EX-${(1001 + i).toString()}`,
    driverId: driver.id,
    driverName: driver.name,
    plate: driver.plate,
    receiveMinor: p.fare,
    feeMinor: p.fee,
    debitMinor: p.fare + p.fee,
    senderWallet: p.wallet,
    status: p.status,
    failureReason: p.reason,
    createdAt: now - p.minsAgo * 60_000,
    simulated: true,
    example: true,
  }))
}

export const isToday = (ts: number, now = Date.now()) => new Date(ts).toDateString() === new Date(now).toDateString()

export function earningsToday(txs: Transaction[], now = Date.now()) {
  const done = txs.filter((t) => t.status === 'completed' && isToday(t.createdAt, now))
  return { minor: done.reduce((s, t) => s + t.receiveMinor, 0), trips: done.length }
}
