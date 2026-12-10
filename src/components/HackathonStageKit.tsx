import { useEffect, useState } from 'react';

type Lang = 'en' | 'om' | 'am';

const I18N: Record<Lang, {
  scopedSession: string;
  testVoice: string;
  signInTitle: string;
  signInSub: string;
  vehicleCode: string;
  pinLabel: string;
  signInBtn: string;
  pointerLabel: string;
  isolatedEarnings: string;
  isolationNote: string;
  copy: string;
  copied: string;
  grantBtn: string;
  settleBtn: (amt: number) => string;
  voiceReady: string;
}> = {
  en: {
    scopedSession: 'Scoped Session · Row-Level Isolation',
    testVoice: '🔊 Test Voice Alert',
    signInTitle: 'Driver Terminal Sign-In',
    signInSub: 'DEVICE SIGNED OUT · ENTER VEHICLE CODE & PIN TO UNLOCK LEDGER',
    vehicleCode: 'Vehicle Code',
    pinLabel: '4-Digit PIN',
    signInBtn: 'Sign In →',
    pointerLabel: 'Open Payments Wallet Pointer (Simulated)',
    isolatedEarnings: 'Isolated Session Total',
    isolationNote: 'Security: Scoped token restricts queries strictly to this driver’s wallet pointer. Other drivers’ balances are blocked.',
    copy: 'Copy',
    copied: '✓ Copied',
    grantBtn: '1. Grant Open Payments Consent (GNAP)',
    settleBtn: (amt) => `2. Settle ${amt} ETB via ILP STREAM →`,
    voiceReady: 'DRIVER VOICE CONFIRMATION PLAYED',
  },
  om: {
    scopedSession: 'Turtii Eegamaa · Daangaa Adda Baafame',
    testVoice: '🔊 Sagalee Mirkaneessaa Yaali',
    signInTitle: 'Terminalii Konkolaachisaatti Seeni',
    signInSub: 'MEESHAA IRRAA BA’EERA · KOODII FI PIN GALCHI',
    vehicleCode: 'Koodii Konkolaataa',
    pinLabel: 'PIN Lakkoofsa 4',
    signInBtn: 'Seeni →',
    pointerLabel: 'Teessoo Open Payments (Fakkeenya)',
    isolatedEarnings: 'Galii Turtii Kanaa',
    isolationNote: 'Nageenya: Turtii kanaan herrega konkolaachisaa kanaa qofaatu mul’ata; kan biroo cufamaadha.',
    copy: 'Garagalchi',
    copied: '✓ Garagalfame',
    grantBtn: '1. Hayyama Open Payments Kenni (GNAP)',
    settleBtn: (amt) => `2. Qarshii ${amt} ETB Karaa ILP Kaffali →`,
    voiceReady: 'MIRKANEESSI SAGALEE DUBBIFAMEERA',
  },
  am: {
    scopedSession: 'የሹፌር ደህንነቱ የተጠበቀ ክፍለ-ጊዜ',
    testVoice: '🔊 የድምፅ ማረጋገጫ ሞክር',
    signInTitle: 'ወደ ሹፌር መቆጣጠሪያ ይግቡ',
    signInSub: 'ከመሳሪያው ወጥተዋል · ለመቀጠል መለያና PIN ያስገቡ',
    vehicleCode: 'የተሽከርካሪ ኮድ',
    pinLabel: 'ባለ 4-አሃዝ PIN',
    signInBtn: 'ግባ →',
    pointerLabel: 'የOpen Payments አድራሻ (ምሳሌ)',
    isolatedEarnings: 'የተነጠለ የክፍለ-ጊዜ ገቢ',
    isolationNote: 'ደህንነት፡ ይህ ክፍለ-ጊዜ የዚህን ሹፌር ሂሳብ ብቻ እንዲያይ ተገድቧል፤ የሌሎች ሹፌሮች መረጃ የተዘጋ ነው።',
    copy: 'ቅዳ',
    copied: '✓ ተቀድቷል',
    grantBtn: '1. የOpen Payments ፈቃድ ስጥ (GNAP)',
    settleBtn: (amt) => `2. ${amt} ብር በILP STREAM ክፈል →`,
    voiceReady: 'የሹፌር የድምፅ ማረጋገጫ ተሰምቷል',
  },
};

type DriverAccount = {
  code: string;
  pin: string;
  name: string;
  plate: string;
  walletPointer: string;
  shiftBalance: number;
};

const INITIAL_DRIVERS: DriverAccount[] = [
  {
    code: 'TX-3425',
    pin: '1234',
    name: 'Muaz (TX-3425)',
    plate: '3-A 83425',
    walletPointer: '$ilp.interledger-test.dev/muaz',
    shiftBalance: 45,
  },
  {
    code: 'TX-0142',
    pin: '1234',
    name: 'Driver TX-0142',
    plate: 'OR-3-A4812',
    walletPointer: '$ilp.example/driver-tx0142',
    shiftBalance: 45,
  },
  {
    code: 'TX-0123',
    pin: '5678',
    name: 'Aboye (TX-0123)',
    plate: 'OR-3-B1904',
    walletPointer: '$ilp.example/driver-tx0123',
    shiftBalance: 55,
  },
  {
    code: 'TX-0000',
    pin: '0000',
    name: 'Misgan (TX-0000)',
    plate: 'OR-3-C7721',
    walletPointer: '$ilp.example/driver-tx0000',
    shiftBalance: 30,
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
  { id: 'jit-merkato', label: 'JIT → Merkato · 15 ETB', from: 'JIT Campus Gate', to: 'Merkato Terminal', fareEtb: 15, driverCode: 'TX-3425', txId: 'TXP-JM-84920' },
  { id: 'ajip-kochi', label: 'Ajip → Kochi · 10 ETB', from: 'Ajip Roundabout', to: 'Kochi', fareEtb: 10, driverCode: 'TX-0123', txId: 'TXP-JM-84921' },
  { id: 'bishishe-hosp', label: 'Bishishe → Hospital · 12 ETB', from: 'Bishishe Market', to: 'JU Specialized Hospital', fareEtb: 12, driverCode: 'TX-0142', txId: 'TXP-JM-84922' },
];

function detectLang(): Lang {
  if (typeof document === 'undefined') return 'en';
  const htmlLang = (document.documentElement.lang || '').toLowerCase();
  if (htmlLang.startsWith('om')) return 'om';
  if (htmlLang.startsWith('am')) return 'am';
  return 'en';
}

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
    // Ignore speech synthesis restrictions
  }
}

export function HackathonStageKit() {
  const [hash, setHash] = useState(() => (typeof window !== 'undefined' ? window.location.hash : ''));
  const [lang, setLang] = useState<Lang>(() => detectLang());
  const [drivers, setDrivers] = useState<DriverAccount[]>(INITIAL_DRIVERS);
  const [signedInCode, setSignedInCode] = useState<string | null>('TX-3425');
  const [loginCode, setLoginCode] = useState('TX-3425');
  const [loginPin, setLoginPin] = useState('1234');
  const [loginError, setLoginError] = useState('');

  const [activePreset, setActivePreset] = useState<RoutePreset | null>(null);
  const [consentGranted, setConsentGranted] = useState(false);
  const [settled, setSettled] = useState(false);
  const [copiedPointer, setCopiedPointer] = useState(false);

  const [ussdOpen, setUssdOpen] = useState(false);
  const [ussdStep, setUssdStep] = useState<'dial' | 'confirm' | 'done'>('dial');
  const [ussdCode, setUssdCode] = useState('*789*3425*15#');

  const t = I18N[lang];
  const activeDriver = drivers.find((d) => d.code === signedInCode) || null;

  const openOpenPaymentsFlow = (preset: RoutePreset) => {
    setActivePreset(preset);
    setConsentGranted(false);
    setSettled(false);
    setCopiedPointer(false);
  };

  const broadcastSettlement = (amount: number, driverCode: string) => {
    try {
      const ch = new BroadcastChannel('taxipay_ilp_sync');
      ch.postMessage({ type: 'SETTLED', amount, driverCode, ts: Date.now() });
      ch.close();
    } catch {
      // Fallback
    }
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
            ? { ...d, shiftBalance: d.shiftBalance + activePreset.fareEtb }
            : d
        )
      );
      speakConfirmation(activePreset.fareEtb, activePreset.driverCode);
      broadcastSettlement(activePreset.fareEtb, activePreset.driverCode);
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
      setLoginError('Invalid Vehicle Code or PIN. Try TX-3425 (1234), TX-0142 (1234), or TX-0123 (5678).');
      return;
    }
    setLoginError('');
    setSignedInCode(match.code);
  };

  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);

    const observer = new MutationObserver(() => setLang(detectLang()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel('taxipay_ilp_sync');
      ch.onmessage = (ev) => {
        if (ev.data?.type === 'SETTLED') {
          const { amount, driverCode } = ev.data;
          setDrivers((prev) =>
            prev.map((d) => (d.code === driverCode ? { ...d, shiftBalance: d.shiftBalance + amount } : d))
          );
          speakConfirmation(amount, driverCode);
        }
      };
    } catch {
      // Ignore
    }

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const anchor = target.closest('a, button');
      const text = (anchor?.textContent || target.textContent || '').trim();

      if (text === 'OM' || text.includes('Afaan')) setLang('om');
      if (text === 'አማ' || text.includes('አማርኛ')) setLang('am');
      if (text === 'EN' || text.includes('English')) setLang('en');

      // Hook into the native "Sign out on this device" button so there is ONE unified sign-out flow!
      if (text.toLowerCase().includes('sign out on this device')) {
        e.preventDefault();
        e.stopPropagation();
        setSignedInCode((prev) => {
          if (prev) setLoginCode(prev);
          setLoginPin('');
          return null;
        });
        return;
      }

      // Sync when user clicks native driver switcher pills (e.g., "TX-3425 · Muaz", "TX-0123 · Aboye")
      if (text.includes('TX-3425')) setSignedInCode('TX-3425');
      if (text.includes('TX-0123')) setSignedInCode('TX-0123');
      if (text.includes('TX-0000')) setSignedInCode('TX-0000');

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
      observer.disconnect();
      if (ch) ch.close();
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const isDriverRoute = hash.startsWith('#/driver');
  const isPayRoute = hash.startsWith('#/pay');

  return (
    <>
      {/* LOCK OVERLAY WHEN DRIVER SIGNS OUT ON /#/driver */}
      {isDriverRoute && !activeDriver && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 8, 23, 0.84)',
            backdropFilter: 'blur(8px)',
            zIndex: 9985,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <form
            onSubmit={handleDriverLogin}
            style={{
              background: '#0f172a',
              color: '#f8fafc',
              width: '100%',
              maxWidth: '420px',
              borderRadius: '20px',
              padding: '24px',
              border: '1px solid #334155',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
            }}
          >
            <div style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700, letterSpacing: '0.04em' }}>
              🔒 {t.signInSub}
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, margin: '6px 0 14px' }}>
              {t.signInTitle}
            </div>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '4px' }}>
                  {t.vehicleCode}
                </label>
                <input
                  value={loginCode}
                  onChange={(e) => setLoginCode(e.target.value)}
                  placeholder="TX-3425"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid #475569',
                    background: '#1e293b',
                    color: '#fff',
                    fontWeight: 700,
                  }}
                />
              </div>
              <div style={{ width: '120px' }}>
                <label style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '4px' }}>
                  {t.pinLabel}
                </label>
                <input
                  type="password"
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value)}
                  placeholder="1234"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid #475569',
                    background: '#1e293b',
                    color: '#fff',
                    fontWeight: 700,
                  }}
                />
              </div>
            </div>

            {loginError && (
              <div style={{ color: '#f87171', fontSize: '12px', marginBottom: '10px', fontWeight: 600 }}>
                {loginError}
              </div>
            )}

            <button
              type="submit"
              style={{
                width: '100%',
                background: '#22c55e',
                color: '#052e16',
                border: 'none',
                borderRadius: '10px',
                padding: '11px 16px',
                fontSize: '14px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {t.signInBtn}
            </button>

            <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '12px', lineHeight: 1.4 }}>
              Demo Accounts: <strong>TX-3425</strong> (PIN: <code>1234</code>) · <strong>TX-0123</strong> (PIN: <code>5678</code>) · <strong>TX-0142</strong> (PIN: <code>1234</code>)
            </div>
          </form>
        </div>
      )}

      {/* UNIFIED DRIVER ISOLATION & VOICE CARD (Single clean card below "Sign out on this device" — no duplicate Log Out button!) */}
      {isDriverRoute && activeDriver && (
        <div
          style={{
            maxWidth: '520px',
            margin: '0 auto 74px',
            padding: '10px 16px 0',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <div
            style={{
              background: '#0f172a',
              color: '#f8fafc',
              borderRadius: '16px',
              padding: '14px',
              border: '1px solid #334155',
              boxShadow: '0 8px 20px rgba(2, 8, 23, 0.14)',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <span
                style={{
                  background: 'rgba(16, 185, 129, 0.18)',
                  color: '#34d399',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '999px',
                }}
              >
                🔒 {t.scopedSession} ({activeDriver.code})
              </span>

              <button
                type="button"
                onClick={() => speakConfirmation(15, activeDriver.code)}
                style={{
                  background: '#1e293b',
                  color: '#38bdf8',
                  border: '1px solid #38bdf8',
                  borderRadius: '8px',
                  padding: '5px 10px',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t.testVoice}
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                background: '#1e293b',
                padding: '10px 12px',
                borderRadius: '10px',
                marginBottom: '8px',
              }}
            >
              <div>
                <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>{t.pointerLabel}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                  <code style={{ color: '#38bdf8', fontWeight: 700, fontSize: '12px' }}>{activeDriver.walletPointer}</code>
                  <button
                    type="button"
                    onClick={() => copyWalletPointer(activeDriver.walletPointer)}
                    style={{
                      background: '#0052ff',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '5px',
                      padding: '2px 7px',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {copiedPointer ? t.copied : t.copy}
                  </button>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>{t.isolatedEarnings}</div>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#4ade80' }}>
                  {activeDriver.shiftBalance}.00 ETB
                </div>
              </div>
            </div>

            <div style={{ fontSize: '10.5px', color: '#94a3b8', lineHeight: 1.35 }}>
              {t.isolationNote}
            </div>
          </div>
        </div>
      )}

      {/* PASSENGER COPYABLE POINTER & CONSENT STRIP ON /#/pay */}
      {isPayRoute && (
        <div
          style={{
            maxWidth: '520px',
            margin: '0 auto 74px',
            padding: '10px 16px 0',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <div
            style={{
              background: '#eff6ff',
              border: '1px solid #93c5fd',
              borderRadius: '14px',
              padding: '10px 12px',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <div style={{ fontSize: '11.5px', color: '#1e3a8a' }}>
              <strong>Pointer:</strong> <code>$ilp.interledger-test.dev/muaz</code>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                onClick={() => copyWalletPointer('$ilp.interledger-test.dev/muaz')}
                style={{
                  background: '#ffffff',
                  color: '#0052ff',
                  border: '1px solid #0052ff',
                  borderRadius: '7px',
                  padding: '5px 9px',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {copiedPointer ? t.copied : t.copy}
              </button>
              <button
                type="button"
                onClick={() => openOpenPaymentsFlow(PRESETS[0])}
                style={{
                  background: '#0052ff',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '7px',
                  padding: '5px 10px',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                GNAP Consent →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom-Right Quick Triggers */}
      <div
        style={{
          position: 'fixed',
          bottom: '14px',
          right: '14px',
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
            padding: '8px 13px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 8px 20px rgba(0,0,0,0.28)',
          }}
        >
          *789# USSD
        </button>
        <button
          type="button"
          onClick={() => openOpenPaymentsFlow(PRESETS[0])}
          style={{
            background: '#0052ff',
            color: '#ffffff',
            border: '1px solid rgba(255,255,255,0.3)',
            borderRadius: '999px',
            padding: '8px 15px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 8px 20px rgba(0,82,255,0.4)',
          }}
        >
          ⚡ Open Payments Demo
        </button>
      </div>

      {/* INTERACTIVE OPEN PAYMENTS CONSENT + VOICE MODAL */}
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
                  : 'Step 1 of 2: Copy Pointer & Grant GNAP Consent'}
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
                    {drivers.find((d) => d.code === activePreset.driverCode)?.walletPointer || '$ilp.interledger-test.dev/muaz'}
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      copyWalletPointer(
                        drivers.find((d) => d.code === activePreset.driverCode)?.walletPointer || '$ilp.interledger-test.dev/muaz'
                      )
                    }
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
                    {copiedPointer ? '✓' : t.copy}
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
                    🔊 {t.voiceReady}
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
                  {consentGranted ? t.settleBtn(activePreset.fareEtb) : t.grantBtn}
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
                  Inspect Driver Terminal (/#/driver) →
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
                    <div>Pay 15.00 ETB to Driver TX-3425</div>
                    <div>Plate: 3-A 83425 (Example)</div>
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
                      Paid 15.00 ETB to TX-3425. Ref: USSD-789-410. Driver notified via SMS.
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
                      speakConfirmation(15, 'TX-3425');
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
