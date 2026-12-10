import { useEffect, useState } from 'react';

type RoutePreset = {
  id: string;
  label: string;
  from: string;
  to: string;
  fareEtb: number;
  plate: string;
  txId: string;
};

const PRESETS: RoutePreset[] = [
  { id: 'jit-merkato', label: 'JIT → Merkato · 15 ETB', from: 'JIT Campus Gate', to: 'Merkato Terminal', fareEtb: 15, plate: 'OR-3-A4812 (TX-0142)', txId: 'TXP-JM-84920' },
  { id: 'ajip-kochi', label: 'Ajip → Kochi · 10 ETB', from: 'Ajip Roundabout', to: 'Kochi', fareEtb: 10, plate: 'OR-3-B1904 (TX-0089)', txId: 'TXP-JM-84921' },
  { id: 'bishishe-hosp', label: 'Bishishe → Hospital · 12 ETB', from: 'Bishishe Market', to: 'JU Specialized Hospital', fareEtb: 12, plate: 'OR-3-C7721 (TX-0215)', txId: 'TXP-JM-84922' },
];

export function HackathonStageKit() {
  const [activeReceipt, setActiveReceipt] = useState<RoutePreset | null>(null);
  const [driverView, setDriverView] = useState(false);
  const [driverBalance, setDriverBalance] = useState(485);
  const [ussdOpen, setUssdOpen] = useState(false);
  const [ussdStep, setUssdStep] = useState<'dial' | 'confirm' | 'done'>('dial');
  const [ussdCode, setUssdCode] = useState('*889*0142*15#');

  const triggerReceipt = (preset: RoutePreset) => {
    setActiveReceipt(preset);
    setDriverView(false);
    setDriverBalance((prev) => prev + preset.fareEtb);
  };

  useEffect(() => {
    // 1. Intercept clicks on any "*889# USSD" link or route preset button on the page
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const anchor = target.closest('a, button');
      const text = (anchor?.textContent || target.textContent || '').trim();

      if (text.includes('*889#')) {
        e.preventDefault();
        setUssdStep('dial');
        setUssdOpen(true);
        return;
      }

      if (text.includes('JIT') && text.includes('Merkato')) {
        triggerReceipt(PRESETS[0]);
      } else if (text.includes('Ajip') && text.includes('Kochi')) {
        triggerReceipt(PRESETS[1]);
      } else if (text.includes('Bishishe') && text.includes('Hospital')) {
        triggerReceipt(PRESETS[2]);
      }
    };

    // 2. Keyboard shortcut "D" triggers 1-Click Stage Demo when not typing in an input
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'd' || e.key === 'D') {
        triggerReceipt(PRESETS[0]);
      } else if (e.key === 'Escape') {
        setActiveReceipt(null);
        setUssdOpen(false);
      }
    };

    document.addEventListener('click', handleClick, true);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  return (
    <>
      {/* Floating Bottom-Right Stage Demo & USSD Quick Bar */}
      <div
        style={{
          position: 'fixed',
          bottom: '16px',
          right: '16px',
          zIndex: 9990,
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
        }}
      >
        <button
          type="button"
          onClick={() => {
            setUssdStep('dial');
            setUssdOpen(true);
          }}
          style={{
            background: '#0f172a',
            color: '#f8fafc',
            border: '1px solid rgba(255,255,255,0.25)',
            borderRadius: '999px',
            padding: '9px 14px',
            fontSize: '12.5px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
          }}
        >
          *889# Offline USSD
        </button>
        <button
          type="button"
          onClick={() => triggerReceipt(PRESETS[0])}
          title="Shortcut: Press D"
          style={{
            background: '#0052ff',
            color: '#ffffff',
            border: '1px solid rgba(255,255,255,0.3)',
            borderRadius: '999px',
            padding: '9px 16px',
            fontSize: '12.5px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(0,82,255,0.4)',
          }}
        >
          ⚡ 1-Click Stage Demo
        </button>
      </div>

      {/* 1. Interactive Live Interledger Settlement & Dual-Wallet Receipt Modal */}
      {activeReceipt && (
        <div
          onClick={() => setActiveReceipt(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 8, 23, 0.72)',
            backdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              color: '#0f172a',
              width: '100%',
              maxWidth: '460px',
              borderRadius: '20px',
              padding: '22px',
              boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
              border: '1px solid #e2e8f0',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span
                style={{
                  background: '#dcfce7',
                  color: '#166534',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: '999px',
                }}
              >
                ✓ Open Payments Settled in 1.4s · Simulated
              </span>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  fontSize: '20px',
                  cursor: 'pointer',
                  color: '#64748b',
                }}
                aria-label="Close receipt"
              >
                ×
              </button>
            </div>

            <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>
              {activeReceipt.from} → {activeReceipt.to}
            </div>
            <div style={{ fontSize: '32px', fontWeight: 800, color: '#0f172a', margin: '4px 0 12px' }}>
              {activeReceipt.fareEtb}.00 ETB{' '}
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#0284c7' }}>(Example Fare)</span>
            </div>

            {/* Route Quick Switcher inside Modal */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => triggerReceipt(p)}
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '5px 10px',
                    borderRadius: '999px',
                    border: p.id === activeReceipt.id ? '1.5px solid #0052ff' : '1px solid #cbd5e1',
                    background: p.id === activeReceipt.id ? '#eff6ff' : '#f8fafc',
                    color: p.id === activeReceipt.id ? '#0052ff' : '#334155',
                    cursor: 'pointer',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Interledger Handshake Visualization */}
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '14px',
                marginBottom: '14px',
                fontSize: '13px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#475569' }}>Sender (Wallet A · Example):</span>
                <strong style={{ color: '#0f172a' }}>$ilp.example/passenger-wallet-a</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#475569' }}>Protocol Path:</span>
                <strong style={{ color: '#0052ff' }}>GNAP Grant ➔ ILP STREAM</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#475569' }}>Receiver (Wallet B · Example):</span>
                <strong style={{ color: '#0f172a' }}>$ilp.example/driver-wallet-b</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#475569' }}>Vehicle & Receipt ID:</span>
                <strong style={{ color: '#0f172a' }}>{activeReceipt.plate} · {activeReceipt.txId}</strong>
              </div>
            </div>

            {/* Dual-Sided Passenger vs Driver Sync View */}
            {driverView && (
              <div
                style={{
                  background: '#0f172a',
                  color: '#f8fafc',
                  borderRadius: '14px',
                  padding: '14px',
                  marginBottom: '14px',
                }}
              >
                <div style={{ fontSize: '11.5px', color: '#38bdf8', fontWeight: 700, marginBottom: '4px' }}>
                  DRIVER RECEIVER SCREEN · {activeReceipt.plate} (SIMULATED)
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: '#cbd5e1' }}>Today’s Settled Shift Total</div>
                    <div style={{ fontSize: '24px', fontWeight: 800, color: '#4ade80' }}>
                      {driverBalance}.00 ETB
                    </div>
                  </div>
                  <span
                    style={{
                      background: 'rgba(74, 222, 128, 0.16)',
                      color: '#4ade80',
                      padding: '6px 10px',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  >
                    +{activeReceipt.fareEtb} ETB Verified
                  </span>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setDriverView((v) => !v)}
                style={{
                  flex: 1,
                  background: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '11px 14px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {driverView ? 'Hide Driver Screen' : 'View on Driver Screen'}
              </button>
              <a
                href="#/pay"
                onClick={() => setActiveReceipt(null)}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  textDecoration: 'none',
                  background: '#0052ff',
                  color: '#ffffff',
                  borderRadius: '12px',
                  padding: '11px 14px',
                  fontSize: '13px',
                  fontWeight: 700,
                }}
              >
                Open Full /#/pay Flow →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 2. Interactive *889# Offline USSD Feature-Phone Simulator */}
      {ussdOpen && (
        <div
          onClick={() => setUssdOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 8, 23, 0.72)',
            backdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#1e293b',
              color: '#f8fafc',
              width: '100%',
              maxWidth: '340px',
              borderRadius: '28px',
              padding: '20px',
              border: '4px solid #334155',
              boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
              fontFamily: 'monospace',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8', marginBottom: '12px' }}>
              <span>Ethio telecom · Offline GSM</span>
              <span>*889# USSD</span>
            </div>

            <div
              style={{
                background: '#d9f99d',
                color: '#1a2e05',
                borderRadius: '14px',
                padding: '16px',
                minHeight: '165px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                fontSize: '13.5px',
                lineHeight: 1.45,
                fontWeight: 600,
              }}
            >
              {ussdStep === 'dial' && (
                <>
                  <div>
                    <div>TaxiPay Jimma USSD (Simulated)</div>
                    <div style={{ marginTop: '8px' }}>Dial taxi code &amp; fare:</div>
                    <input
                      value={ussdCode}
                      onChange={(e) => setUssdCode(e.target.value)}
                      style={{
                        width: '100%',
                        marginTop: '6px',
                        padding: '6px 8px',
                        borderRadius: '6px',
                        border: '1px solid #4d7c0f',
                        background: '#ecfccb',
                        color: '#1a2e05',
                        fontFamily: 'monospace',
                        fontWeight: 700,
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '11.5px', marginTop: '10px' }}>Format: *889*DriverID*Amount#</div>
                </>
              )}

              {ussdStep === 'confirm' && (
                <>
                  <div>
                    <div>Pay 15.00 ETB to Driver TX-0142</div>
                    <div>Plate: OR-3-A4812 (Example)</div>
                    <div style={{ marginTop: '8px' }}>1. Confirm via Wallet A</div>
                    <div>2. Cancel</div>
                  </div>
                  <div style={{ fontSize: '11.5px' }}>No internet required · ILP Bridge</div>
                </>
              )}

              {ussdStep === 'done' && (
                <>
                  <div>
                    <div>✓ SMS Receipt (Simulated)</div>
                    <div style={{ marginTop: '6px' }}>
                      Paid 15.00 ETB to TX-0142. Ref: USSD-889-410. Driver notified via SMS.
                    </div>
                  </div>
                  <div style={{ fontSize: '11.5px' }}>Settled to Wallet B</div>
                </>
              )}
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
              <button
                type="button"
                onClick={() => setUssdOpen(false)}
                style={{
                  flex: 1,
                  background: '#334155',
                  color: '#f8fafc',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '10px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
              {ussdStep !== 'done' ? (
                <button
                  type="button"
                  onClick={() => setUssdStep(ussdStep === 'dial' ? 'confirm' : 'done')}
                  style={{
                    flex: 1,
                    background: '#22c55e',
                    color: '#052e16',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '10px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {ussdStep === 'dial' ? 'Send *889#' : '1 · Confirm'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setUssdStep('dial')}
                  style={{
                    flex: 1,
                    background: '#38bdf8',
                    color: '#082f49',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '10px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Dial Again
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
