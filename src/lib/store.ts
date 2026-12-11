import { useSyncExternalStore } from 'react'
import { EXAMPLE_DRIVERS, type Driver, type Transaction } from './domain'

export type State = {
  driverId: string | null
  registered: Driver[]
  transactions: Transaction[]
}

const KEY = 'taxipay:v1'
const empty: State = { driverId: null, registered: [], transactions: [] }

function load(): State {
  if (typeof localStorage === 'undefined') return empty
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...empty, ...(JSON.parse(raw) as State) } : empty
  } catch {
    return empty
  }
}

let state: State = load()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load()
      emit()
    }
  })
}

export function getState() {
  return state
}

export function setState(update: (s: State) => State) {
  state = update(state)
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* keep working in memory */
  }
  emit()
}

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useAppState(): State {
  return useSyncExternalStore(subscribe, getState, () => empty)
}

export async function syncFromBackend() {
  if (typeof fetch === 'undefined') return
  try {
    const res = await fetch('/api/bootstrap')
    if (!res.ok) return
    const data = (await res.json()) as { drivers: Driver[]; transactions: Transaction[] }
    const nonExampleDrivers = data.drivers.filter((d) => !d.example)
    setState((s) => ({
      ...s,
      driverId: s.driverId ?? (nonExampleDrivers.length > 0 ? nonExampleDrivers[0].id : null),
      registered: nonExampleDrivers.length > 0 ? nonExampleDrivers : s.registered,
      transactions: data.transactions.length > 0 ? data.transactions : s.transactions,
    }))
  } catch {
    /* offline or unit tests */
  }
}

if (typeof window !== 'undefined') {
  void syncFromBackend()
}

export const allDrivers = (s: State): Driver[] => [...s.registered, ...EXAMPLE_DRIVERS]

export function findDriver(s: State, query: string): Driver | undefined {
  const q = query.trim().toLowerCase()
  return allDrivers(s).find(
    (d) => d.id.toLowerCase() === q || d.code.toLowerCase() === q || d.walletAddress.toLowerCase() === q,
  )
}

export const currentDriver = (s: State) => (s.driverId ? allDrivers(s).find((d) => d.id === s.driverId) ?? null : null)

export const transactionsFor = (s: State, driverId: string) =>
  s.transactions.filter((t) => t.driverId === driverId).sort((a, b) => b.createdAt - a.createdAt)

export function registerDriver(d: Driver) {
  setState((s) => ({ ...s, driverId: d.id, registered: [d, ...s.registered.filter((r) => r.id !== d.id)] }))
  if (typeof fetch !== 'undefined') {
    void fetch('/api/drivers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d),
    })
  }
}

export function signInAsExample(driverId: string, seed: Transaction[]) {
  setState((s) => ({
    ...s,
    driverId,
    transactions: [...s.transactions.filter((t) => !(t.example && t.driverId === driverId)), ...seed],
  }))
}

export function selectDriver(driverId: string) {
  setState((s) => ({ ...s, driverId }))
}

export function signOut() {
  setState((s) => ({ ...s, driverId: null }))
}

const OUTBOX_KEY = "taxipay.outbox.v1"

export function getOutbox(): Transaction[] {
  if (typeof localStorage === "undefined") return []
  try {
    const raw = localStorage.getItem(OUTBOX_KEY)
    return raw ? (JSON.parse(raw) as Transaction[]) : []
  } catch {
    return []
  }
}

function saveOutbox(items: Transaction[]) {
  if (typeof localStorage === "undefined") return
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(items))
  } catch {}
}

export async function flushOutbox() {
  if (typeof fetch === "undefined") return
  if (typeof navigator !== "undefined" && !navigator.onLine) return
  const queue = getOutbox()
  if (!queue.length) return
  const remaining: Transaction[] = []
  for (const tx of queue) {
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": tx.id },
        body: JSON.stringify({ ...tx, payerPhone: (typeof localStorage !== 'undefined' ? localStorage.getItem('taxipay_payer_phone') || '' : '') }),
      })
      if (!res.ok) remaining.push(tx)
    } catch {
      remaining.push(tx)
    }
  }
  saveOutbox(remaining)
  emit()
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => { void flushOutbox() })
}

const MY_DRIVERS_KEY = 'taxipay_my_drivers:v1'

export function getMyRecentDriverIds(): string[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(MY_DRIVERS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function rememberMyDriver(driverId?: string) {
  if (!driverId || typeof localStorage === 'undefined') return
  try {
    const next = [driverId, ...getMyRecentDriverIds().filter((id) => id !== driverId)].slice(0, 20)
    localStorage.setItem(MY_DRIVERS_KEY, JSON.stringify(next))
  } catch {}
}

export function upsertTransaction(tx: Transaction) {
  if (tx.driverId) rememberMyDriver(tx.driverId)
  const duplicate = state.transactions.find(
    (t) =>
      t.id === tx.id ||
      (t.driverId === tx.driverId &&
        t.debitMinor === tx.debitMinor &&
        t.status === tx.status &&
        Math.abs(t.createdAt - tx.createdAt) < 15000 &&
        t.id !== tx.id)
  )
  if (duplicate && duplicate.id !== tx.id) return

  setState((s) => ({ ...s, transactions: [tx, ...s.transactions.filter((t) => t.id !== tx.id)] }))
  if (typeof fetch !== "undefined") {
    const offline = typeof navigator !== "undefined" && !navigator.onLine
    if (offline) {
      const q = getOutbox()
      saveOutbox([tx, ...q.filter((item) => item.id !== tx.id)])
      emit()
      return
    }
    void fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": tx.id },
      body: JSON.stringify({ ...tx, payerPhone: (typeof localStorage !== 'undefined' ? localStorage.getItem('taxipay_payer_phone') || '' : '') }),
    }).catch(() => {
      const q = getOutbox()
      saveOutbox([tx, ...q.filter((item) => item.id !== tx.id)])
      emit()
    })
  }
}

export function resetDevice() {
  setState(() => empty)
}
