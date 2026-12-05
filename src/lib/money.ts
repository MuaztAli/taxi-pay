/**
 * Money is always carried as integer minor units with the Open Payments
 * asset description alongside (ETB, scale 2), never as floats.
 */
export type Amount = {
  value: number // minor units, e.g. 1500 = ETB 15.00
  assetCode: 'ETB'
  assetScale: 2
}

export const etb = (minor: number): Amount => ({ value: Math.round(minor), assetCode: 'ETB', assetScale: 2 })

/** Parse what a person typed ("15", "15.5", "15.50", "1,250") into minor units. */
export function parseEtb(input: string): number | null {
  let cleaned = input.trim().replace(/^ETB\s*/i, '').replace(/\s/g, '')
  // Commas only as thousands separators: "1,250" is fine, "15,00" is ambiguous and rejected.
  if (cleaned.includes(',')) {
    if (!/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(cleaned)) return null
    cleaned = cleaned.replace(/,/g, '')
  }
  if (!/^\d{1,6}(\.\d{0,2})?$/.test(cleaned)) return null
  const [whole, frac = ''] = cleaned.split('.')
  return Number(whole) * 100 + Number((frac + '00').slice(0, 2))
}

const plain = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "15.00" */
export const formatValue = (minor: number) => plain.format(minor / 100)

/** "ETB 15.00" — the currency code stays Latin in every language, as on Ethiopian receipts. */
export const formatEtb = (minor: number) => `ETB ${formatValue(minor)}`

/** Fee in basis points, rounded half-up to the nearest santim. */
export const feeFor = (minor: number, basisPoints: number) => Math.round((minor * basisPoints) / 10_000)
