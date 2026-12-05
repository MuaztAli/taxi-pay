import { describe, expect, it } from 'vitest'
import { am } from '../../i18n/am'
import { en } from '../../i18n/en'
import { om } from '../../i18n/om'
import { fmt } from '../../i18n'
import { EXAMPLE_DRIVERS } from '../domain'
import { earningsToday, exampleHistory } from '../examples'

type Tree = { [k: string]: string | Tree }
const leaves = (t: Tree, p = ''): [string, string][] =>
  Object.entries(t).flatMap(([k, v]) => (typeof v === 'string' ? [[p + k, v] as [string, string]] : leaves(v, `${p}${k}.`)))
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',')

describe('translations', () => {
  const base = new Map(leaves(en as unknown as Tree))
  for (const [name, dict] of [['om', om], ['am', am]] as const) {
    it(`${name} has every key, non-empty, with the same placeholders`, () => {
      const other = new Map(leaves(dict as unknown as Tree))
      expect([...other.keys()].sort()).toEqual([...base.keys()].sort())
      for (const [k, v] of other) {
        expect(v.trim(), k).not.toBe('')
        expect(placeholders(v), k).toBe(placeholders(base.get(k)!))
      }
    })
  }
  it('says Simulated in every language', () => {
    for (const d of [en, om, am]) expect(d.common.simulated.length).toBeGreaterThan(0)
  })
  it('never names a real wallet provider', () => {
    const all = [en, om, am].flatMap((d) => leaves(d as unknown as Tree).map(([, v]) => v)).join(' ')
    expect(all).not.toMatch(/telebirr|cbe ?birr|m-?pesa|amole|hellocash/i)
  })
  it('fills placeholders', () => {
    expect(fmt('Pay {name} {amount}', { name: 'A', amount: 'ETB 1.00' })).toBe('Pay A ETB 1.00')
  })
})

describe('example data', () => {
  const now = new Date('2026-12-05T15:00:00').getTime()
  const history = exampleHistory(EXAMPLE_DRIVERS[0], now)
  it('is labelled as example and simulated', () => {
    expect(history.length).toBeGreaterThan(3)
    expect(history.every((t) => t.example && t.simulated)).toBe(true)
  })
  it('counts only completed trips from today', () => {
    const today = earningsToday(history, now)
    const expected = history.filter((t) => t.status === 'completed' && new Date(t.createdAt).toDateString() === new Date(now).toDateString())
    expect(today.trips).toBe(expected.length)
    expect(today.minor).toBe(expected.reduce((s, t) => s + t.receiveMinor, 0))
  })
})
