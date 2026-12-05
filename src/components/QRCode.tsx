import { useMemo } from 'react'
import { qrMatrix, qrPath } from '../lib/qr'

/**
 * Crisp SVG QR code. Finder patterns are redrawn as rounded squares for the
 * TaxiPay look; the data modules stay square so every phone camera reads it.
 * `label` is the accessible name (what the code does, not the URL).
 */
export function QRCode({ value, label, size = 240, fg = '#0a1a33', bg = '#ffffff', className }: {
  value: string; label: string; size?: number; fg?: string; bg?: string; className?: string
}) {
  const { d, n } = useMemo(() => {
    const m = qrMatrix(value)
    const count = m.length
    // Blank the three finder areas so we can draw styled ones.
    const blank = (r0: number, c0: number) => {
      for (let r = r0; r < r0 + 7; r++) for (let c = c0; c < c0 + 7; c++) m[r][c] = false
    }
    blank(0, 0); blank(0, count - 7); blank(count - 7, 0)
    return { d: qrPath(m), n: count }
  }, [value])

  const quiet = 4
  const total = n + quiet * 2
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`} transform={`translate(${x + quiet} ${y + quiet})`}>
      <rect x="0.5" y="0.5" width="6" height="6" rx="1.8" fill="none" stroke={fg} strokeWidth="1" />
      <rect x="2" y="2" width="3" height="3" rx="0.9" fill={fg} />
    </g>
  )
  return (
    <svg className={className} width={size} height={size} viewBox={`0 0 ${total} ${total}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={total} height={total} fill={bg} />
      <path d={d} fill={fg} />
      <g shapeRendering="geometricPrecision">
        {finder(0, 0)}
        {finder(n - 7, 0)}
        {finder(0, n - 7)}
      </g>
    </svg>
  )
}
