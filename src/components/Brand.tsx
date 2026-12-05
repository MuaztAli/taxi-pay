/**
 * The TaxiPay mark: the minibus livery as a coin. A disc split into a white
 * upper half and a blue lower half, separated by a dark band — the stripe that
 * runs along Ethiopia's blue-and-white taxis. It reads at 16px as a two-tone
 * coin and at poster size as the livery itself, without copying any operator's
 * branding.
 */
type MarkProps = { size?: number; variant?: 'tile' | 'disc'; title?: string; className?: string }

export function Mark({ size = 32, variant = 'tile', title, className }: MarkProps) {
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const }
  if (variant === 'disc') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} {...a11y}>
        <path d="M2 14.6a14 14 0 0 1 28 0z" fill="#fff" />
        <path d="M2 17.4a14 14 0 0 0 28 0z" fill="var(--livery)" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} {...a11y}>
      <rect width="32" height="32" rx="9" fill="var(--ink)" />
      <path d="M6.4 15a9.6 9.6 0 0 1 19.2 0z" fill="#fff" />
      <path d="M6.4 17.4a9.6 9.6 0 0 0 19.2 0z" fill="var(--livery)" />
    </svg>
  )
}

type LogoProps = { size?: number; tone?: 'ink' | 'light'; showPlace?: boolean; className?: string }

/** Mark + wordmark. The wordmark is set in Inter with tight tracking; "Jimma" is an optional serif locator. */
export function Logo({ size = 30, tone = 'ink', showPlace = false, className }: LogoProps) {
  return (
    <span className={`logo logo--${tone} ${className ?? ''}`} style={{ ['--logo-size' as string]: `${size}px` }}>
      <Mark size={size} variant={tone === 'light' ? 'disc' : 'tile'} />
      <span className="logo__word">
        TaxiPay
        {showPlace && <span className="logo__place">Jimma</span>}
      </span>
    </span>
  )
}
