import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useT } from '../../i18n'
import { allDrivers, useAppState } from '../../lib/store'
import { navigate } from '../../lib/router'
import { parseScanned } from '../../lib/qr'
import { findDriver, getState } from '../../lib/store'
import { AppBar, AppScreen } from '../../components/chrome'
import { Icon } from '../../components/Icon'
import { Button, Plate } from '../../components/ui'

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> }
type DetectorCtor = new (opts: { formats: string[] }) => Detector
const BarcodeDetectorCtor = (globalThis as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector
const canScan = typeof window !== 'undefined' && !!BarcodeDetectorCtor && !!navigator.mediaDevices?.getUserMedia

export function ScanPage() {
  const t = useT()
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [camera, setCamera] = useState<'off' | 'on' | 'denied'>('off')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  const go = (value: string) => {
    const parsed = parseScanned(value)
    const driver = parsed && findDriver(getState(), parsed.driverQuery)
    if (!driver) {
      setError(t.scan.notFound)
      return false
    }
    stop()
    navigate(`/pay/${driver.id}${parsed.fareMinor ? `?amount=${parsed.fareMinor}` : ''}`, { replace: true })
    return true
  }

  const stop = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop())
    streamRef.current = null
    setCamera((c) => (c === 'on' ? 'off' : c))
  }

  const state = useAppState()
  const start = async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      streamRef.current = stream
      setCamera('on')
      const v = videoRef.current!
      v.srcObject = stream
      await v.play()
    } catch {
      setCamera('denied')
    }
  }

  // Detection loop while the camera runs.
  useEffect(() => {
    if (camera !== 'on' || !BarcodeDetectorCtor) return
    const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] })
    let alive = true
    const tick = async () => {
      if (!alive || !videoRef.current) return
      try {
        const found = await detector.detect(videoRef.current)
        if (found[0] && go(found[0].rawValue)) return
      } catch {
        /* frame not ready */
      }
      setTimeout(tick, 280)
    }
    tick()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera])

  useEffect(() => () => streamRef.current?.getTracks().forEach((tr) => tr.stop()), [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    go(code)
  }

  return (
    <AppScreen tone="night">
      <AppBar tone="light" back="/" title={t.scan.title} />
      <div className="scan on-dark">
        <div className={`viewfinder${camera === 'on' ? ' is-live' : ''}`}>
          <video ref={videoRef} playsInline muted aria-hidden="true" />
          <span className="viewfinder__c viewfinder__c--tl" /><span className="viewfinder__c viewfinder__c--tr" />
          <span className="viewfinder__c viewfinder__c--bl" /><span className="viewfinder__c viewfinder__c--br" />
          {camera !== 'on' && (
            <div className="viewfinder__idle">
              <Icon name="qr" size={44} strokeWidth={1.3} />
              {canScan && camera !== 'denied' && (
                <Button variant="light" size="m" icon="camera" onClick={start}>{t.scan.start}</Button>
              )}
            </div>
          )}
          {camera === 'on' && <span className="viewfinder__sweep" aria-hidden="true" />}
        </div>
        <p className="scan__hint" role="status">
          {camera === 'denied' ? t.scan.denied : canScan ? t.scan.hint : t.scan.unsupported}
        </p>
        {camera === 'on' && <Button variant="ghost" size="m" onClick={stop}>{t.scan.stop}</Button>}

        <form className="scan__form" onSubmit={submit} noValidate>
          <label htmlFor="taxi-code" className="scan__label">{t.scan.codeLabel}</label>
          <div className="scan__row">
            <input
              id="taxi-code"
              className="scan__input"
              value={code}
              onChange={(e) => { setCode(e.target.value); setError(null) }}
              placeholder={t.scan.codePlaceholder}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'scan-err' : undefined}
            />
            <Button variant="light" size="m" type="submit" disabled={!code.trim()}>{t.scan.find}</Button>
          </div>
          {error && <p id="scan-err" className="scan__error" role="alert"><Icon name="alert" size={15} />{error}</p>}
        </form>

        {(() => {
          const all = allDrivers(state);
          const q = code.trim().toLowerCase();
          const recentIds: string[] = [];
          for (const tx of state.transactions || []) {
            if (tx.driverId && !recentIds.includes(tx.driverId)) {
              recentIds.push(tx.driverId);
            }
          }
          const recentDrivers = recentIds
            .map((id) => all.find((d) => d.id === id))
            .filter((d): d is NonNullable<typeof d> => Boolean(d));
          const displayedDrivers = q
            ? recentDrivers.filter(
                (d) =>
                  d.code.toLowerCase().includes(q) ||
                  d.name.toLowerCase().includes(q) ||
                  d.plate.toLowerCase().includes(q)
              )
            : recentDrivers;

          return (
            <div className="scan__examples">
              <p className="scan__label">{t.scan.examples}</p>
              {displayedDrivers.length > 0 ? (
                <ul>
                  {displayedDrivers.map((d) => (
                    <li key={d.id}>
                      <button type="button" className="example-taxi" onClick={() => go(d.code)}>
                        <Icon name={d.vehicle} size={20} />
                        <span className="example-taxi__text">
                          <span>{d.code}</span>
                          <span className="example-taxi__name">{d.name}</span>
                        </span>
                        <Plate plate={d.plate} size="s" />
                        <Icon name="chevronRight" size={18} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="scan__hint" style={{ marginTop: "6px" }}>
                  {q
                    ? "No matching recent taxi — tap Find taxi → to look up a new code."
                    : "No recent taxis yet — scan a QR code or enter a TX code above."}
                </p>
              )}
            </div>
          );
        })()}
      </div>
    </AppScreen>
  )
}
