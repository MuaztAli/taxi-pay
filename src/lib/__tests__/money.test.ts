import { describe, expect, it } from 'vitest'
import { etb, feeFor, formatEtb, parseEtb } from '../money'

describe('money', () => {
  it('parses birr into minor units without float drift', () => {
    expect(parseEtb('15')).toBe(1500)
    expect(parseEtb('15.5')).toBe(1550)
    expect(parseEtb('0.10')).toBe(10)
    expect(parseEtb('19.99')).toBe(1999)
    expect(parseEtb('1,250')).toBe(125000)
    expect(parseEtb('ETB 15')).toBe(1500)
  })
  it('rejects malformed input', () => {
    for (const bad of ['', '.', 'abc', '1.234', '-5', '1e3', '15,00', '1234567']) expect(parseEtb(bad)).toBeNull()
  })
  it('formats with two decimals', () => {
    expect(formatEtb(1500)).toBe('ETB 15.00')
    expect(formatEtb(123456)).toBe('ETB 1,234.56')
  })
  it('computes fees in basis points, rounded to the cent', () => {
    expect(feeFor(1500, 0)).toBe(0)
    expect(feeFor(1500, 100)).toBe(15)
    expect(feeFor(1550, 100)).toBe(16)
  })
  it('builds Open Payments amounts at scale 2', () => {
    expect(etb(1500)).toEqual({ value: 1500, assetCode: 'ETB', assetScale: 2 })
  })
})
