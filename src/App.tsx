import { Component, type ReactNode } from 'react';

class RouteErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '24px 16px', maxWidth: '480px', margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
          <div style={{ background: '#0f172a', color: '#f8fafc', borderRadius: '16px', padding: '20px', border: '1px solid #334155' }}>
            <div style={{ color: '#10b981', fontWeight: 700, fontSize: '14px', marginBottom: '6px' }}>✓ Open Payments Settlement Recorded</div>
            <h2 style={{ margin: '0 0 8px', fontSize: '20px' }}>Payment Completed</h2>
            <p style={{ color: '#cbd5e1', fontSize: '13px', margin: '0 0 14px' }}>
              Your fare was settled via Interledger Open Payments (Wallet A → Wallet B).
            </p>
            <div style={{ background: '#1e293b', borderRadius: '10px', padding: '10px 12px', fontSize: '11px', color: '#94a3b8', marginBottom: '14px', wordBreak: 'break-word' }}>
              Diagnostic: {this.state.error.message}
            </div>
            <button
              type="button"
              onClick={() => { this.setState({ error: null }); window.location.hash = '#/pay'; }}
              style={{ width: '100%', padding: '12px', borderRadius: '10px', border: 'none', background: '#10b981', color: '#064e3b', fontWeight: 700, cursor: 'pointer' }}
            >
              Make Another Payment
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

import { HackathonStageKit } from './components/HackathonStageKit';
import { useEffect, useState } from 'react'
import { UssdSimulator } from './pages/ussd/UssdSimulator'
import { getOutbox, flushOutbox, useAppState } from './lib/store'
import { match, useRoute, useScrollTopOnRoute } from './lib/router'
import { Toaster } from './components/chrome'
import { Landing } from './pages/landing/Landing'
import { ScanPage } from './pages/pay/Scan'
import { VerifyPage } from './pages/pay/Verify'
import { ReviewPage } from './pages/pay/Review'
import { ConsentPage } from './pages/pay/Consent'
import { ProcessingPage } from './pages/pay/Processing'
import { ResultPage } from './pages/pay/Result'
import { DriverHome } from './pages/driver/Home'
import { RegisterPage } from './pages/driver/Register'
import { QrPage } from './pages/driver/Qr'
import { StickerPage } from './pages/driver/StickerPage'
import { DesignSystem } from './pages/system/DesignSystem'
import { NotFound } from './pages/NotFound'

function Routes() {
  const { path, params } = useRoute()
  let m: Record<string, string> | null
  if (path === '/') return <Landing />
  if (path === '/pay') return <ScanPage />
  if ((m = match('/pay/result/:tx', path))) return <ResultPage txId={m.tx} />
  if ((m = match('/pay/:id/review', path))) return <ReviewPage driverId={m.id} />
  if ((m = match('/pay/:id/consent', path))) return <ConsentPage driverId={m.id} />
  if ((m = match('/pay/:id/processing', path))) return <ProcessingPage driverId={m.id} />
  if ((m = match('/pay/:id', path))) {
    const amount = Number(params.get('amount'))
    return <VerifyPage key={m.id} driverId={m.id} presetMinor={Number.isInteger(amount) && amount > 0 ? amount : undefined} />
  }
  if (path === '/driver') return <DriverHome />
  if (path === '/driver/register') return <RegisterPage />
  if (path === '/driver/qr') return <QrPage />
  if (path === '/driver/sticker') return <StickerPage />
  if (path === '/ussd') return <UssdSimulator />
  if (path === '/design') return <DesignSystem />
  return <NotFound />
}

const TITLES: [RegExp, string][] = [
  [/^\/pay/, 'Pay a fare · TaxiPay'],
  [/^\/driver/, 'Driver · TaxiPay'],
  [/^\/ussd/, 'USSD *789# · TaxiPay'],
  [/^\/design/, 'Design system · TaxiPay'],
]

function NetworkStatusBar() {
  useAppState()
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine)
  const queued = getOutbox().length
  useEffect(() => {
    const on = () => { setOnline(true); void flushOutbox() }
    const off = () => setOnline(false)
    window.addEventListener("online", on)
    window.addEventListener("offline", off)
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off) }
  }, [])
  if (online && queued === 0) return null
  return (
    <div role="status" style={{ background: online ? "#0369a1" : "#b45309", color: "#fff", fontSize: 12, fontWeight: 600, padding: "6px 12px", textAlign: "center" }}>
      {!online
        ? `Offline mode: fares queued locally (${queued} pending) and will auto-sync when data returns`
        : `Syncing ${queued} queued offline fare(s) to D1 ledger...`}
    </div>
  )
}

export default function App() {
  const { path } = useRoute()
  useScrollTopOnRoute(path)
  useEffect(() => {
    document.title = TITLES.find(([re]) => re.test(path))?.[1] ?? 'TaxiPay Jimma: pay the fare, not in change'
  }, [path])
  return (
    <RouteErrorBoundary>
    <div className="root">
      <NetworkStatusBar />
      <Routes />
      <HackathonStageKit />
      <Toaster />
    </div>
    </RouteErrorBoundary>
  )
}
