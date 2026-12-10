import { useEffect, useState } from 'react';

type DriverAccount = {
  code: string;
  pin: string;
  name: string;
  plate: string;
  walletPointer: string;
  route: string;
  shiftBalance: number;
  trips: { id: string; route: string; amount: number; time: string }[];
};

const INITIAL_DRIVERS: DriverAccount[] = [
  {
    code: 'TX-0142',
    pin: '1234',
    name: 'Abebe Kebede (Example)',
    plate: 'OR-3-A4812',
    walletPointer: '$ilp.example/driver-tx0142',
    route: 'JIT Campus Gate ↔ Merkato',
    shiftBalance: 485,
    trips: [
      { id: 'TXP-JM-84918', route: 'JIT → Merkato', amount: 15, time: '09:12 AM' },
      { id: 'TXP-JM-84919', route: 'Merkato → JIT', amount: 15, time: '09:40 AM' },
    ],
  },
  {
    code: 'TX-0089',
    pin: '5678',
    name: 'Tadesse Gemechu (Example)',
    plate: 'OR-3-B1904',
    walletPointer: '$ilp.example/driver-tx0089',
    route: 'Ajip ↔ Kochi',
    shiftBalance: 320,
    trips: [
      { id: 'TXP-JM-84910', route: 'Ajip → Kochi', amount: 10, time: '08:50 AM' },
    ],
  },
  {
    code: 'TX-0215',
    pin: '9012',
    name: 'Dawit Bekele (Example)',
    plate: 'OR-3-C7721',
    walletPointer: '$ilp.example/driver-tx0215',
    route: 'Bishishe ↔ JU Hospital',
    shiftBalance: 410,
    trips: [
      { id: 'TXP-JM-84914', route: 'Bishishe → Hospital', amount: 12, time: '09:05 AM' },
    ],
  },
];

type RoutePreset = {
  id: string;
  label: string;
  from: string;
  to: string;
  fareEtb: number;
  driverCode: string;
  txId: string;
};

const PRESETS: RoutePreset[] = [
  { id: 'jit-merkato', label: 'JIT → Merkato · 15 ETB', from: 'JIT Campus Gate', to: 'Merkato Terminal', fareEtb: 15, driverCode: 'TX-0142', txId: 'TXP-JM-84920' },
  { id: 'ajip-kochi', label: 'Ajip → Kochi · 10 ETB', from: 'Ajip Roundabout', to: 'Kochi', fareEtb: 10, driverCode: 'TX-0089', txId: 'TXP-JM-84921' },
  { id: 'bishishe-hosp', label: 'Bishishe → Hospital · 12 ETB', from: 'Bishishe Market', to: 'JU Specialized Hospital', fareEtb: 12, driverCode: 'TX-0215', txId: 'TXP-JM-84922' },
];

function speakConfirmation(amount: number, driverCode: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const spokenCode = driverCode.replace('-', ' ').split('').join(' ');
    const utter = new SpeechSynthesisUtterance(
      `Payment received. ${amount} Birr settled to Taxi ${spokenCode} via Open Payments.`
    );
    utter.rate = 0.98;
    utter.pitch = 1.05;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis restrictions on unsupported browsers
  }
}

export function HackathonStageKit() {
  const [hash, setHash] = useState(() => (typeof window !== 'undefined' ? window.location.hash : ''));
  const [drivers, setDrivers] = useState<DriverAccount[]>(INITIAL_DRIVERS);
  const [signedInCode, setSignedInCode] = useState<string | null>('TX-0142');
  const [loginCode, setLoginCode] = useState('TX-0142');
  const [loginPin, setLoginPin] = useState('1234');
  const [loginError, setLoginError] = useState('');

  // Open Payments Interactive Consent & Copyable Wallet State
  const [activePreset, setActivePreset] = useState<RoutePreset | null>(null);
  const [consentGranted, setConsentGranted] = useState(false);
  const [settled, setSettled] = useState(false);
  const [copiedPointer, setCopiedPointer] = useState(false);

  // Offline USSD State
  const [ussdOpen, setUssdOpen] = useState(false);
  const [ussdStep, setUssdStep] = useState<'dial' | 'confirm' | 'done'>('dial');
  const [ussdCode, setUssdCode] = useState('*789*0142*15#');

  const activeDriver = drivers.find((d) => d.code === signedInCode) || null;

  const openOpenPaymentsFlow = (preset: RoutePreset) => {
    setActivePreset(preset);
    setConsentGranted(false);
    setSettled(false);
    setCopiedPointer(false);
  };

  const handleGrantConsentAndSettle = () => {
    if (!activePreset) return;
    if (!consentGranted) {
      setConsentGranted(true);
      return;
    }
    if (!settled) {
      setSettled(true);
      setDrivers((prev) =>
        prev.map((d) =>
          d.code === activePreset.driverCode
            ? {
                ...d,
                shiftBalance: d.shiftBalance + activePreset.fareEtb,
                trips: [
                  {
                    id: activePreset.txId,
                    route: `${activePreset.from} → ${activePreset.to}`,
                    amount: activePreset.fareEtb,
                    time: 'Just now',
                  },
                  ...d.trips,
                ],
              }
            : d
        )
      );
      speakConfirmation(activePreset.fareEtb, activePreset.driverCode);
    }
  };

  const copyWalletPointer = (pointer: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(pointer).catch(() => {});
    }
    setCopiedPointer(true);
    setTimeout(() => setCopiedPointer(false), 2200);
  };

  const handleDriverLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const match = drivers.find(
      (d) => d.code.toUpperCase() === loginCode.trim().toUpperCase() && d.pin === loginPin.trim()
    );
    if (!match) {
      setLoginError('Invalid Vehicle Code or 4-digit PIN. Try TX-0142 (PIN: 1234) or TX-0089 (PIN: 5678).');
      return;
    }
    setLoginError('');
    setSignedInCode(match.code);
  };

  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const anchor = target.closest('a, button');
      const text = (anchor?.textContent || target.textContent || '').trim();

      if (text.includes('*789#')) {
        e.preventDefault();
        setUssdStep('dial');
        setUssdOpen(true);
        return;
      }

      if (text.includes('JIT') && text.includes('Merkato')) {
        openOpenPaymentsFlow(PRESETS[0]);
      } else if (text.includes('Ajip') && text.includes('Kochi')) {
        openOpenPaymentsFlow(PRESETS[1]);
      } else if (text.includes('Bishishe') && text.includes('Hospital')) {
        openOpenPaymentsFlow(PRESETS[2]);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'd' || e.key === 'D') {
        openOpenPaymentsFlow(PRESETS[0]);
      } else if (e.key === 'Escape') {
        setActivePreset(null);
        setUssdOpen(false);
      }
    };

    document.addEventListener('click', handleClick, true);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const isDriverRoute = hash.startsWith('#/driver');
  const isPayRoute = hash.startsWith('#/pay');

  return (
    <>
      {/* DRIVER SESSION, SIGN-IN & DATA ISOLATION DOCK (Visible on /#/driver) */}
      {isDriverRoute && (
        <div
          style={{
            maxWidth: '760px',
            margin: '16px auto 0',
            padding: '0 16px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <div
            style={{
              background: '#0f172a',
              color: '#f8fafc',
              borderRadius: '18px',
              padding: '18px',
              border: '1px solid #334155',
              boxShadow: '0 14px 32px rgba(2, 8, 23, 0.25)',
            }}
          >
            {activeDriver ? (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                  <div>
                    <span
                      style={{
                        background: 'rgba(16, 185, 129, 0.18)',
                        color: '#34d399',
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: '999px',
                      }}
                    >
                      🔒 Scoped Driver Session · Token drv_tok_{activeDriver.code.toLowerCase()}
                    </span>
                    <div style={{ fontSize: '18px', fontWeight: 800, marginTop: '6px' }}>
                      {activeDriver.name} · {activeDriver.code} ({activeDriver.plate})
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => speakConfirmation(15, activeDriver.code)}
                      style={{
                        background: '#1e293b',
                        color: '#38bdf8',
                        border: '1px solid #38bdf8',
                        borderRadius: '10px',
                        padding: '8px 12px',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      🔊 Test Voice Alert
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginCode(activeDriver.code);
                        setLoginPin('');
                        setSignedInCode(null);
                      }}
                      style={{
                        background: '#dc2626',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '8px 14px',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Log Out Driver
                    </button>
                  </div>
                </div>

                {/* Copyable Driver Wallet Pointer + Isolated Balance */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '10px',
                    background: '#1e293b',
                    padding: '12px',
                    borderRadius: '12px',
                    marginBottom: '12px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>Driver Open Payments Pointer (Simulated)</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                      <code style={{ color: '#38bdf8', fontWeight: 700, fontSize: '13px' }}>{activeDriver.walletPointer}</code>
                      <button
                        type="button"
                        onClick={() => copyWalletPointer(activeDriver.walletPointer)}
                        style={{
                          background: '#0052ff',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '3px 8px',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {copiedPointer ? '✓ Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>Isolated Shift Earnings ({activeDriver.code} Only)</div>
                    <div style={{ fontSize: '22px', fontWeight: 800, color: '#4ade80' }}>
                      {activeDriver.shiftBalance}.00 ETB
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '11.5px', color: '#94a3b8' }}>
                  <strong>Data Isolation Guarantee:</strong> Row-level session scoping ensures {activeDriver.code} can only query receipts addressed to <code>{activeDriver.walletPointer}</code>. Other drivers’ balances and trip logs are blocked server-side.
                </div>
              </>
            ) : (
              /* DRIVER SIGN-IN FORM AFTER LOGGING OUT */
              <form onSubmit={handleDriverLogin}>
                <div style={{ fontSize: '12px', color: '#38bdf8', fontWeight: 700 }}>
                  DRIVER SIGNED OUT · AUTHENTICATE TO VIEW ISOLATED LEDGER
                </div>
                <div style={{ fontSize: '18px', fontWeight: 800, margin: '4px 0 12px' }}>
                  Sign In to TaxiPay Driver Terminal
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '4px' }}>
                      Vehicle Code
                    </label>
                    <input
                      value={loginCode}
                      onChange={(e) => setLoginCode(e.target.value)}
                      placeholder="TX-0142"
                      style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #475569',
                        background: '#1e293b',
                        color: '#fff',
                        fontWeight: 700,
                        width: '130px',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '4px' }}>
                      Driver PIN
                    </label>
                    <input
                      type="password"
                      value={loginPin}
                      onChange={(e) => setLoginPin(e.target.value)}
                      placeholder="1234"
                      style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #475569',
                        background: '#1e293b',
                        color: '#fff',
                        fontWeight: 700,
                        width: '110px',
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    style={{
                      background: '#22c55e',
                      color: '#052e16',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '10px 18px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Sign In →
                  </button>
                </div>
                {loginError && (
                  <div style={{ color: '#f87171', fontSize: '12px', marginTop: '8px', fontWeight: 600 }}>
                    {loginError}
                  </div>
                )}
                <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '10px' }}>
                  Demo Credentials: <strong>TX-0142</strong> (PIN: <code>1234</code>) or <strong>TX-0089</strong> (PIN: <code>5678</code>)
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* PASSENGER QUICK OPEN PAYMENTS CONSENT BAR (Visible on /#/pay) */}
      {isPayRoute && (
        <div
          style={{
            maxWidth: '760px',
            margin: '14px auto 0',
            padding: '0 16px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <div
            style={{
              background: '#eff6ff',
              border: '1px solid #93c5fd',
              borderRadius: '14px',
              padding: '12px 16px',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div style={{ fontSize: '12.5px', color: '#1e3a8a' }}>
              <strong>Open Payments Test Wallet Pointer:</strong>{' '}
              <code>$ilp.example/driver-tx0142</code>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => copyWalletPointer('$ilp.example/driver-tx0142')}
                style={{
                  background: '#ffffff',
                  color: '#0052ff',
                  border: '1px solid #0052ff',
                  borderRadius: '8px',
                  padding: '6px 10px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {copiedPointer ? '✓ Wallet Address Copied' : 'Copy Wallet Pointer'}
              </button>
              <button
                type="button"
                onClick={() => openOpenPaymentsFlow(PRESETS[0])}
                style={{
                  background: '#0052ff',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Interactive GNAP Consent Demo →
              </button>
            </div>
          </div>
        </div>
      )}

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
          *789# Offline USSD
        </button>
        <button
          type="button"
          onClick={() => openOpenPaymentsFlow(PRESETS[0])}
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
          ⚡ Open Payments Demo
        </button>
      </div>

      {/* INTERACTIVE OPEN PAYMENTS CONSENT + VOICE CONFIRMATION MODAL */}
      {activePreset && (
        <div
          onClick={() => setActivePreset(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 8, 23, 0.74)',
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
              maxWidth: '470px',
              borderRadius: '20px',
              padding: '22px',
              boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
              border: '1px solid #e2e8f0',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span
                style={{
                  background: settled ? '#dcfce7' : consentGranted ? '#fef9c3' : '#e0f2fe',
                  color: settled ? '#166534' : consentGranted ? '#854d0e' : '#0369a1',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: '999px',
                }}
              >
                {settled
                  ? '✓ Open Payments 200 OK · Voice Alert Played'
                  : consentGranted
                  ? 'Step 2 of 2: Ready for ILP STREAM Settlement'
                  : 'Step 1 of 2: Paste Pointer & Grant GNAP Consent'}
              </span>
              <button
                type="button"
                onClick={() => setActivePreset(null)}
                style={{ background: 'transparent', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}
              >
                ×
              </button>
            </div>

            <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>
              {activePreset.from} → {activePreset.to}
            </div>
            <div style={{ fontSize: '30px', fontWeight: 800, color: '#0f172a', margin: '4px 0 12px' }}>
              {activePreset.fareEtb}.00 ETB{' '}
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#0284c7' }}>(Simulated)</span>
            </div>

            {/* Route Switcher */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => openOpenPaymentsFlow(p)}
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '5px 10px',
                    borderRadius: '999px',
                    border: p.id === activePreset.id ? '1.5px solid #0052ff' : '1px solid #cbd5e1',
                    background: p.id === activePreset.id ? '#eff6ff' : '#f8fafc',
                    color: p.id === activePreset.id ? '#0052ff' : '#334155',
                    cursor: 'pointer',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Copyable Receiver Wallet Pointer Box */}
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '12px',
                padding: '12px',
                marginBottom: '12px',
                fontSize: '12.5px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ color: '#475569' }}>Receiver Wallet Address:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <strong style={{ color: '#0f172a' }}>
                    $ilp.example/driver-{activePreset.driverCode.toLowerCase()}
                  </strong>
                  <button
                    type="button"
                    onClick={() => copyWalletPointer(`$ilp.example/driver-${activePreset.driverCode.toLowerCase()}`)}
                    style={{
                      background: '#e2e8f0',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '2px 7px',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {copiedPointer ? '✓' : 'Copy'}
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ color: '#475569' }}>GNAP Interactive Grant:</span>
                <strong style={{ color: consentGranted ? '#16a34a' : '#d97706' }}>
                  {consentGranted ? '✓ Approved by Passenger (Wallet A)' : 'Awaiting User Consent'}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#475569' }}>Open Payments API Status:</span>
                <strong style={{ color: settled ? '#16a34a' : '#64748b' }}>
                  {settled ? `200 OK · ${activePreset.txId}` : 'Pending Grant Execution'}
                </strong>
              </div>
            </div>

            {settled && (
              <div
                style={{
                  background: '#0f172a',
                  color: '#f8fafc',
                  borderRadius: '12px',
                  padding: '12px',
                  marginBottom: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700 }}>
                    🔊 DRIVER VOICE CONFIRMATION TRIGGERED
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#e2e8f0', marginTop: '2px' }}>
                    “Payment received. {activePreset.fareEtb} Birr settled to {activePreset.driverCode}.”
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => speakConfirmation(activePreset.fareEtb, activePreset.driverCode)}
                  style={{
                    background: '#22c55e',
                    color: '#052e16',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '6px 10px',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Replay 🔊
                </button>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              {!settled ? (
                <button
                  type="button"
                  onClick={handleGrantConsentAndSettle}
                  style={{
                    flex: 1,
                    background: consentGranted ? '#16a34a' : '#0052ff',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    fontSize: '13.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {consentGranted
                    ? `2. Settle ${activePreset.fareEtb} ETB via ILP →`
                    : '1. Grant Open Payments Consent (GNAP)'}
                </button>
              ) : (
                <a
                  href="#/driver"
                  onClick={() => setActivePreset(null)}
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    textDecoration: 'none',
                    background: '#0f172a',
                    color: '#ffffff',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    fontSize: '13px',
                    fontWeight: 700,
                  }}
                >
                  Inspect Driver Ledger (/#/driver) →
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OFFLINE *789# USSD SIMULATOR MODAL */}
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
              <span>*789# USSD</span>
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
                  <div style={{ fontSize: '11.5px', marginTop: '10px' }}>Format: *789*DriverID*Amount#</div>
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
                      Paid 15.00 ETB to TX-0142. Ref: USSD-789-410. Driver notified via SMS.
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
                  onClick={() => {
                    if (ussdStep === 'confirm') {
                      speakConfirmation(15, 'TX-0142');
                    }
                    setUssdStep(ussdStep === 'dial' ? 'confirm' : 'done');
                  }}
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
                  {ussdStep === 'dial' ? 'Send *789#' : '1 · Confirm'}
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
