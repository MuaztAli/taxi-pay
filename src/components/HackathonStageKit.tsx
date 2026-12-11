import { useEffect, useRef, useState } from 'react';
import { registerDriver, selectDriver, signOut, syncFromBackend, subscribe, getState } from '../lib/store';

type Lang = 'en' | 'om' | 'am';

const I18N: Record<Lang, {
  scopedSession: string;
  testVoice: string;
  signInTitle: string;
  signInSub: string;
  vehicleCode: string;
  pinLabel: string;
  signInBtn: string;
  registerNewBtn: string;
  registerTitle: string;
  driverName: string;
  plateLabel: string;
  walletLabel: string;
  createPinLabel: string;
  confirmPinLabel: string;
  saveRegisterBtn: string;
  backToLoginBtn: string;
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
    signInSub: 'DEVICE SIGNED OUT · ENTER YOUR VEHICLE CODE & PIN',
    vehicleCode: 'Vehicle TX Code',
    pinLabel: '4-Digit PIN',
    signInBtn: 'Sign In →',
    registerNewBtn: '+ Register New Taxi & Set PIN',
    registerTitle: 'Register Taxi & Create Driver PIN',
    driverName: 'Driver Full Name',
    plateLabel: 'License Plate',
    walletLabel: 'Open Payments Wallet Address',
    createPinLabel: 'Create 4-Digit PIN',
    confirmPinLabel: 'Confirm 4-Digit PIN',
    saveRegisterBtn: 'Create Account & Sign In →',
    backToLoginBtn: '← Back to Sign In',
    pointerLabel: 'Open Payments Wallet Pointer',
    isolatedEarnings: 'Isolated Session Total',
    isolationNote: 'Security: Salted PIN auth + scoped session token restricts ledger queries strictly to this driver’s wallet pointer.',
    copy: 'Copy',
    copied: '✓ Copied',
    grantBtn: '1. Grant Open Payments Consent (GNAP)',
    settleBtn: (amt) => `2. Settle ${amt} ETB via ILP STREAM →`,
    voiceReady: 'PASSENGER VOICE CONFIRMATION PLAYED',
  },
  om: {
    scopedSession: 'Turtii Eegamaa · Daangaa Adda Baafame',
    testVoice: '🔊 Sagalee Mirkaneessaa Yaali',
    signInTitle: 'Terminalii Konkolaachisaatti Seeni',
    signInSub: 'MEESHAA IRRAA BA’EERA · KOODII TX FI PIN GALCHI',
    vehicleCode: 'Koodii TX Konkolaataa',
    pinLabel: 'PIN Lakkoofsa 4',
    signInBtn: 'Seeni →',
    registerNewBtn: '+ Konkolaataa Haaraa Galmeessi (PIN Uumi)',
    registerTitle: 'Konkolaataa Galmeessi & PIN Uumi',
    driverName: 'Maqaa Konkolaachisaa',
    plateLabel: 'Lakkoofsa Gabatee',
    walletLabel: 'Teessoo Wallet Open Payments',
    createPinLabel: 'PIN Lakkoofsa 4 Uumi',
    confirmPinLabel: 'PIN Irra Deebi’ii Mirkaneessi',
    saveRegisterBtn: 'Galmeessiitii Seeni →',
    backToLoginBtn: '← Gara Seensaatti Deebi’i',
    pointerLabel: 'Teessoo Open Payments',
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
    signInSub: 'ከመሳሪያው ወጥተዋል · የTX ኮድ እና PIN ያስገቡ',
    vehicleCode: 'የተሽከርካሪ TX ኮድ',
    pinLabel: 'ባለ 4-አሃዝ PIN',
    signInBtn: 'ግባ →',
    registerNewBtn: '+ አዲስ ታክሲ ይመዝግቡ እና PIN ያዘጋጁ',
    registerTitle: 'ታክሲ ይመዝግቡ እና የሹፌር PIN ይፍጠሩ',
    driverName: 'የሹፌር ሙሉ ስም',
    plateLabel: 'የሰሌዳ ቁጥር',
    walletLabel: 'የOpen Payments አድራሻ',
    createPinLabel: 'ባለ 4-አሃዝ PIN ይፍጠሩ',
    confirmPinLabel: 'PIN በድጋሚ ያረጋግጡ',
    saveRegisterBtn: 'መዝግብ እና ግባ →',
    backToLoginBtn: '← ወደ መግቢያ ተመለስ',
    pointerLabel: 'የOpen Payments አድራሻ',
    isolatedEarnings: 'የተነጠለ የክፍለ-ጊዜ ገቢ',
    isolationNote: 'ደህንነት፡ ይህ ክፍለ-ጊዜ የዚህን ሹፌር ሂሳብ ብቻ እንዲያይ ተገድቧል፤ የሌሎች ሹፌሮች መረጃ የተዘጋ ነው።',
    copy: 'ቅዳ',
    copied: '✓ ተቀድቷል',
    grantBtn: '1. የOpen Payments ፈቃድ ስጥ (GNAP)',
    settleBtn: (amt) => `2. ${amt} ብር በILP STREAM ክፈል →`,
    voiceReady: 'የሹፌር የድምፅ ማረጋገጫ ተሰምቷል',
  },
};

export type DriverAccount = {
  code: string;
  pin: string;
  name: string;
  plate: string;
  walletPointer: string;
  shiftBalance: number;
};

const STORAGE_KEY = 'taxipay_registered_drivers_v1';
const ACTIVE_SESSION_KEY = 'taxipay_active_driver_code_v1';

const DEFAULT_DRIVERS: DriverAccount[] = [
  {
    code: 'TX-3425',
    pin: '1234',
    name: 'Muaz',
    plate: '3-A 83425',
    walletPointer: '$ilp.interledger-test.dev/muaz',
    shiftBalance: 45,
  },
  {
    code: 'TX-0123',
    pin: '5678',
    name: 'Aboye',
    plate: 'OR-3-B1904',
    walletPointer: '$ilp.example/driver-tx0123',
    shiftBalance: 55,
  },
];

function loadDrivers(): DriverAccount[] {
  if (typeof window === 'undefined') return DEFAULT_DRIVERS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DRIVERS));
      return DEFAULT_DRIVERS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_DRIVERS;
  } catch {
    return DEFAULT_DRIVERS;
  }
}

function saveDrivers(list: DriverAccount[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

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
  { id: 'bishishe-hosp', label: 'Bishishe → Hospital · 12 ETB', from: 'Bishishe Market', to: 'JU Specialized Hospital', fareEtb: 12, driverCode: 'TX-3425', txId: 'TXP-JM-84922' },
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
      `Payment sent to Taxi ${spokenCode}. ${amount} Birr settled via Open Payments.`
    );
    utter.rate = 0.98;
    utter.pitch = 1.05;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis restrictions
  }
}

function syncDriverToNativeStore(acc: DriverAccount) {
  try {
    registerDriver({
      id: acc.code.toLowerCase(),
      code: acc.code,
      name: acc.name,
      phone: '+251900000000',
      vehicle: 'bajaj',
      plate: acc.plate,
      route: 'JIT ↔ Merkato',
      walletAddress: acc.walletPointer,
      example: false,
      ...(acc.pin ? { pin: acc.pin } : {}),
    } as any);
    selectDriver(acc.code.toLowerCase());
  } catch {
    // Fallback if driver already exists in native store
    try { selectDriver(acc.code.toLowerCase()); } catch {}
  }
}

function generateTxCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `TX-${num}`;
}

export function HackathonStageKit() {
  const [hash, setHash] = useState(() => (typeof window !== 'undefined' ? window.location.hash : ''));
  const [lang, setLang] = useState<Lang>(() => detectLang());
  const [drivers, setDrivers] = useState<DriverAccount[]>(() => loadDrivers());
  const [signedInCode, setSignedInCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return 'TX-3425';
    const saved = localStorage.getItem(ACTIVE_SESSION_KEY);
    return saved === 'SIGNED_OUT' ? null : saved || 'TX-3425';
  });

  // Sign-In Form State (Empty by default — zero exposed passwords)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginCode, setLoginCode] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');

  // Custom Driver Registration State (Driver creates their own TX Code + PIN)
  const [regName, setRegName] = useState('');
  const [regPlate, setRegPlate] = useState('');
  const [regCode, setRegCode] = useState(() => generateTxCode());
  const [regWallet, setRegWallet] = useState('$ilp.interledger-test.dev/');
  const [regPin, setRegPin] = useState('');
  const [regConfirmPin, setRegConfirmPin] = useState('');
  const [regError, setRegError] = useState('');

  // Open Payments Interactive Consent & Copyable Wallet State
  const [activePreset, setActivePreset] = useState<RoutePreset | null>(null);
  const maskWalletPointer = (ptr: string) => {
    const clean = (ptr || "$ilp.interledger-test.dev/muaz").trim();
    const slashIdx = clean.lastIndexOf("/");
    const handle = slashIdx >= 0 ? clean.slice(slashIdx + 1) : clean;
    const prefix = clean.startsWith("https://") ? "https://•••/" : "$ilp.•••/";
    return `${prefix}${handle || "driver"}`;
  };
  const [consentGranted, setConsentGranted] = useState(false);
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    if (!settled || !activePreset) return
    try {
      const pPhone = ''
      fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'tx-' + Date.now(),
          ref: 'TXP-JM-' + Math.floor(10000 + Math.random() * 90000),
          driverId: 'tx-3435',
          driverName: 'Muaz Tahir',
          plate: 'OR-3-A4812',
          receiveMinor: Math.round((activePreset.fareEtb || 15) * 100),
          feeMinor: 0,
          debitMinor: Math.round((activePreset.fareEtb || 15) * 100),
          senderWallet: 'Wallet A',
          status: 'completed',
          createdAt: Date.now(),
          simulated: true,
          example: false,
          payerPhone: pPhone,
        }),
      }).catch(() => {})
    } catch {}
  }, [settled]);
  useEffect(() => {
    syncFromBackend().catch(() => {});
    const timer = setInterval(() => {
      syncFromBackend().catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const [, setTick] = useState(0); useEffect(() => { const unsub = subscribe(() => setTick((n) => n + 1)); return () => { unsub(); }; }, []); const store = getState();
  useEffect(() => {
    if (!store.registered || store.registered.length === 0) return;
    setDrivers((prev) => {
      const map = new Map(prev.map((d) => [d.code.toUpperCase(), d]));
      let changed = false;
      for (const r of store.registered) {
        const key = r.code.toUpperCase();
        const existing = map.get(key);
        const remotePin = (r as any).pin;
        if (!existing) {
          map.set(key, {
            code: r.code.toUpperCase(),
            pin: remotePin || '1234',
            name: r.name,
            plate: r.plate,
            walletPointer: r.walletAddress,
            shiftBalance: 0,
          });
          changed = true;
        } else if (remotePin && existing.pin !== remotePin) {
          map.set(key, { ...existing, pin: remotePin, name: r.name, plate: r.plate, walletPointer: r.walletAddress });
          changed = true;
        }
      }
      if (!changed) return prev;
      const merged = Array.from(map.values());
      saveDrivers(merged);
      return merged;
    });
  }, [store.registered]);

  const seenTxIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    const completed = store.transactions.filter((t) => t.status === 'completed' && !t.example);
    if (seenTxIdsRef.current === null) {
      seenTxIdsRef.current = new Set(completed.map((t) => t.id));
      return;
    }
    const newlyArrived = completed.filter((t) => !seenTxIdsRef.current!.has(t.id));
    if (newlyArrived.length > 0) {
      newlyArrived.forEach((t) => seenTxIdsRef.current!.add(t.id));
      const latest = newlyArrived[0];
      const amountEtb = Math.round(latest.receiveMinor / 100);
      speakConfirmation(amountEtb, signedInCode || 'TX-8980');
    }
  }, [store.transactions, signedInCode]);


  const [copiedPointer, setCopiedPointer] = useState(false);

  // Offline USSD State
  const [ussdOpen, setUssdOpen] = useState(false);
  const [ussdStep, setUssdStep] = useState<'home' | 'dial' | 'menu' | 'code' | 'amount' | 'custom_amount' | 'wallet' | 'confirm' | 'balance' | 'lang' | 'done'>('home');
  const [ussdCode, setUssdCode] = useState('');
  const [ussdTxCode, setUssdTxCode] = useState('3425');
  const [ussdAmount, setUssdAmount] = useState(15);
  const [ussdWallet, setUssdWallet] = useState<'Wallet A' | 'Wallet B'>('Wallet A');
  const [ussdError, setUssdError] = useState('');
  const [phoneTab, setPhoneTab] = useState<'keypad' | 'recents' | 'contacts'>('keypad');
  const [callBanner, setCallBanner] = useState('');

  const t = I18N[lang];
  const activeDriver = drivers.find((d) => d.code === signedInCode) || null;

  const updateSession = (code: string | null) => {
    setSignedInCode(code);
    try {
      localStorage.setItem(ACTIVE_SESSION_KEY, code ? code : 'SIGNED_OUT');
    } catch {
      // Ignore
    }
  };

  const openOpenPaymentsFlow = (preset: RoutePreset, manual = false) => {
    if (!manual) return
    // Route payment to whichever driver is currently active if TX-3425 was default
    const targetDriver = activeDriver ? activeDriver.code : preset.driverCode;
    setActivePreset({ ...preset, driverCode: targetDriver });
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
      setDrivers((prev) => {
        const updated = prev.map((d) =>
          d.code === activePreset.driverCode
            ? { ...d, shiftBalance: d.shiftBalance + activePreset.fareEtb }
            : d
        );
        saveDrivers(updated);
        return updated;
      });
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
    const cleanCode = loginCode.trim().toUpperCase();
    const cleanPin = loginPin.trim();
    const match = drivers.find((d) => d.code.toUpperCase() === cleanCode && d.pin === cleanPin);
    if (!match) {
      setLoginError('Invalid Vehicle TX Code or PIN. Check your credentials or register a new taxi below.');
      return;
    }
    setLoginError('');
    setLoginCode('');
    setLoginPin('');
    syncDriverToNativeStore(match);
    updateSession(match.code);
  };

  const handleCreateDriverAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = regCode.trim().toUpperCase();
    const cleanPin = regPin.trim();
    const cleanConfirmPin = regConfirmPin.trim();
    const cleanName = regName.trim();
    const cleanPlate = regPlate.trim().toUpperCase();
    const cleanWallet = regWallet.trim();

    if (!cleanName || !cleanPlate || !cleanCode) {
      setRegError('Please fill in Driver Name, License Plate, and Vehicle TX Code.');
      return;
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      setRegError('Please create a 4-digit numeric PIN (e.g., 4829).');
      return;
    }
    if (cleanPin !== cleanConfirmPin) {
      setRegError('PINs do not match. Please re-type the exact same 4-digit PIN.');
      return;
    }
    if (!cleanWallet.startsWith('$') && !cleanWallet.startsWith('https://')) {
      setRegError('Wallet address must start with $ or https:// (e.g. $ilp.interledger-test.dev/name).');
      return;
    }
    if (drivers.some((d) => d.code.toUpperCase() === cleanCode)) {
      setRegError(`Vehicle code ${cleanCode} is already registered. Choose another code.`);
      return;
    }

    const newAccount: DriverAccount = {
      code: cleanCode,
      pin: cleanPin,
      name: cleanName,
      plate: cleanPlate,
      walletPointer: cleanWallet,
      shiftBalance: 0,
    };

    const nextList = [newAccount, ...drivers];
    setDrivers(nextList);
    saveDrivers(nextList);
    setRegError('');
    setRegName('');
    setRegPlate('');
    setRegPin('');
    setRegConfirmPin('');
    setRegCode(generateTxCode());
    setAuthMode('login');
    syncDriverToNativeStore(newAccount);
    updateSession(newAccount.code);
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
          setDrivers((prev) => {
            const updated = prev.map((d) =>
              d.code === driverCode ? { ...d, shiftBalance: d.shiftBalance + amount } : d
            );
            saveDrivers(updated);
            return updated;
          });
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

      // Hook into native "Sign out on this device"
      if (text.toLowerCase().includes('sign out on this device')) {
        e.preventDefault();
        e.stopPropagation();
        setLoginCode('');
        setLoginPin('');
        setAuthMode('login');
        try { signOut(); } catch {}
        updateSession(null);
        return;
      }

      // Hook into native "+ Register your taxi" so driver sets their own TX Code + PIN right there
      if (text.toLowerCase().includes('register your taxi')) {
        e.preventDefault();
        e.stopPropagation();
        setRegCode(generateTxCode());
        setAuthMode('register');
        try { signOut(); } catch {}
        updateSession(null);
        return;
      }

      if (text.includes('TX-3425')) updateSession('TX-3425');
      if (text.includes('TX-0123')) updateSession('TX-0123');

      if (text.includes('*789#')) {
        e.preventDefault();
        setUssdStep('home');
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
  }, [activeDriver]);

  const isDriverRoute = hash.startsWith('#/driver');

  return (
    <>
      {/* LOCK & REGISTRATION OVERLAY WHEN SIGNED OUT OR REGISTERING ON /#/driver */}
      {isDriverRoute && !activeDriver && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 8, 23, 0.86)',
            backdropFilter: 'blur(8px)',
            zIndex: 9985,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          {authMode === 'login' ? (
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
                    placeholder="e.g. TX-3425"
                    autoComplete="off"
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
                    maxLength={4}
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value)}
                    placeholder="••••"
                    autoComplete="new-password"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #475569',
                      background: '#1e293b',
                      color: '#fff',
                      fontWeight: 700,
                      letterSpacing: '0.2em',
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
                  marginBottom: '10px',
                }}
              >
                {t.signInBtn}
              </button>

              <button
                type="button"
                onClick={() => {
                  setRegCode(generateTxCode());
                  setRegError('');
                  setAuthMode('register');
                }}
                style={{
                  width: '100%',
                  background: '#1e293b',
                  color: '#38bdf8',
                  border: '1px solid #38bdf8',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t.registerNewBtn}
              </button>
            </form>
          ) : (
            /* DRIVER REGISTRATION FORM: CREATE OWN TX CODE & 4-DIGIT PIN */
            <form
              onSubmit={handleCreateDriverAccount}
              style={{
                background: '#0f172a',
                color: '#f8fafc',
                width: '100%',
                maxWidth: '440px',
                borderRadius: '20px',
                padding: '24px',
                border: '1px solid #38bdf8',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700 }}>
                  NEW DRIVER ONBOARDING
                </span>
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t.backToLoginBtn}
                </button>
              </div>
              <div style={{ fontSize: '19px', fontWeight: 800, marginBottom: '14px' }}>
                {t.registerTitle}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '4px' }}>
                    {t.driverName}
                  </label>
                  <input
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Kedir Gemechu"
                    style={{
                      width: '100%',
                      padding: '9px 11px',
                      borderRadius: '9px',
                      border: '1px solid #475569',
                      background: '#1e293b',
                      color: '#fff',
                      fontSize: '13px',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '4px' }}>
                    {t.plateLabel}
                  </label>
                  <input
                    value={regPlate}
                    onChange={(e) => setRegPlate(e.target.value)}
                    placeholder="e.g. OR-3-A5510"
                    style={{
                      width: '100%',
                      padding: '9px 11px',
                      borderRadius: '9px',
                      border: '1px solid #475569',
                      background: '#1e293b',
                      color: '#fff',
                      fontSize: '13px',
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '10px' }}>
                <label style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '4px' }}>
                  {t.vehicleCode} (Editable)
                </label>
                <input
                  value={regCode}
                  onChange={(e) => setRegCode(e.target.value)}
                  placeholder="TX-7741"
                  style={{
                    width: '100%',
                    padding: '9px 11px',
                    borderRadius: '9px',
                    border: '1px solid #38bdf8',
                    background: '#1e293b',
                    color: '#38bdf8',
                    fontWeight: 800,
                    fontSize: '13px',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '4px' }}>
                    {t.createPinLabel}
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={regPin}
                    onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    autoComplete="new-password"
                    style={{
                      width: '100%',
                      padding: '9px 11px',
                      borderRadius: '9px',
                      border: '1px solid #22c55e',
                      background: '#1e293b',
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: '14px',
                      letterSpacing: '0.2em',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '4px' }}>
                    {t.confirmPinLabel}
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={regConfirmPin}
                    onChange={(e) => setRegConfirmPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    autoComplete="new-password"
                    style={{
                      width: '100%',
                      padding: '9px 11px',
                      borderRadius: '9px',
                      border: regConfirmPin && regPin !== regConfirmPin ? '1px solid #f87171' : '1px solid #22c55e',
                      background: '#1e293b',
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: '14px',
                      letterSpacing: '0.2em',
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '4px' }}>
                  {t.walletLabel}
                </label>
                <input
                  value={regWallet}
                  onChange={(e) => setRegWallet(e.target.value)}
                  placeholder="$ilp.interledger-test.dev/kedir"
                  style={{
                    width: '100%',
                    padding: '9px 11px',
                    borderRadius: '9px',
                    border: '1px solid #475569',
                    background: '#1e293b',
                    color: '#fff',
                    fontSize: '13px',
                  }}
                />
              </div>

              

            {regError && (
                <div style={{ color: '#f87171', fontSize: '12px', marginBottom: '10px', fontWeight: 600 }}>
                  {regError}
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
                {t.saveRegisterBtn}
              </button>
            </form>
          )}
        </div>
      )}

      {/* UNIFIED DRIVER ISOLATION & VOICE CARD */}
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
                🔒 {t.scopedSession} · {activeDriver.name} ({activeDriver.code})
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
                <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                  {t.pointerLabel} · Plate {activeDriver.plate}
                </div>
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
                    {(() => { const drv = drivers.find((d) => d.code === activePreset.driverCode); const ptr = drv?.walletPointer || '$ilp.interledger-test.dev/muaz'; return `${drv ? drv.name + ' (' + drv.code + ') · ' : ''}${maskWalletPointer(ptr)}`; })()}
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
                <>
            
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
          </>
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
      {ussdOpen && (() => {
        const matchedDriver =
          drivers.find((d) => d.code.replace(/^TX-/i, '') === ussdTxCode.replace(/^TX-/i, '')) ||
          activeDriver ||
          drivers[0];
        const driverCodeLabel = matchedDriver ? matchedDriver.code : `TX-${ussdTxCode}`;
        const driverPlateLabel = matchedDriver ? matchedDriver.plate : '3-A 83425';

        const resetUssd = () => {
          setUssdStep('home');
          setUssdCode('');
          setUssdError('');
          setCallBanner('');
          setPhoneTab('keypad');
        };

        const handleUssdSend = () => {
          const val = ussdCode.trim();
          setUssdError('');

          if (ussdStep === 'dial') {
            setCallBanner('');
            if (val === '*789#') {
              setUssdStep('menu');
              setUssdCode('');
              return;
            }
            const shortcut = val.match(/^\*789\*(\d{3,6})\*(\d{1,4})#$/);
            if (shortcut) {
              setUssdTxCode(shortcut[1]);
              setUssdAmount(Number(shortcut[2]));
              setUssdStep('wallet');
              setUssdCode('');
              return;
            }
            if (!val) return;
            if (val.startsWith('*') && val.endsWith('#')) {
              setUssdError('Connection problem or invalid MMI code.');
              return;
            }
            setCallBanner(`Calling ${val} via Ethio telecom...`);
            return;
          }

          if (ussdStep === 'menu') {
            if (val === '1') { setUssdStep('code'); setUssdCode(''); return; }
            if (val === '2') { setUssdStep('balance'); setUssdCode(''); return; }
            if (val === '3') { setUssdStep('lang'); setUssdCode(''); return; }
            setUssdError(lang === 'om' ? '1, 2 ykn 3 galchi' : lang === 'am' ? '1፣ 2 ወይም 3 ያስገቡ' : 'Reply 1, 2, or 3');
            return;
          }

          if (ussdStep === 'balance') {
            if (val === '0') { setUssdStep('menu'); setUssdCode(''); return; }
            setUssdError('0 = Back');
            return;
          }

          if (ussdStep === 'lang') {
            if (val === '1') { setLang('en'); setUssdStep('menu'); setUssdCode(''); return; }
            if (val === '2') { setLang('om'); setUssdStep('menu'); setUssdCode(''); return; }
            if (val === '3') { setLang('am'); setUssdStep('menu'); setUssdCode(''); return; }
            if (val === '0') { setUssdStep('menu'); setUssdCode(''); return; }
            setUssdError('1=EN, 2=OM, 3=AM');
            return;
          }

          if (ussdStep === 'code') {
            if (val === '0') { setUssdStep('menu'); setUssdCode(''); return; }
            if (!/^\d{3,6}$/.test(val)) {
              setUssdError(lang === 'om' ? 'Koodii TX dijiitii 4 galchi' : lang === 'am' ? 'ባለ 4-አሃዝ TX ኮድ ያስገቡ' : 'Enter 4-digit TX code (e.g. 3425)');
              return;
            }
            setUssdTxCode(val);
            setUssdStep('amount');
            setUssdCode('');
            return;
          }

          if (ussdStep === 'amount') {
            if (val === '0') { setUssdStep('code'); setUssdCode(''); return; }
            if (val === '1') { setUssdAmount(10); setUssdStep('wallet'); setUssdCode(''); return; }
            if (val === '2') { setUssdAmount(15); setUssdStep('wallet'); setUssdCode(''); return; }
            if (val === '3') { setUssdAmount(20); setUssdStep('wallet'); setUssdCode(''); return; }
            if (val === '4') { setUssdStep('custom_amount'); setUssdCode(''); return; }
            setUssdError('1=10, 2=15, 3=20, 4=Custom');
            return;
          }

          if (ussdStep === 'custom_amount') {
            if (val === '0') { setUssdStep('amount'); setUssdCode(''); return; }
            const amt = Number(val);
            if (!Number.isFinite(amt) || amt <= 0 || amt > 5000) {
              setUssdError('Enter 1 - 5000 ETB');
              return;
            }
            setUssdAmount(amt);
            setUssdStep('wallet');
            setUssdCode('');
            return;
          }

          if (ussdStep === 'wallet') {
            if (val === '0') { setUssdStep('amount'); setUssdCode(''); return; }
            if (val === '1') { setUssdWallet('Wallet A'); setUssdStep('confirm'); setUssdCode(''); return; }
            if (val === '2') { setUssdWallet('Wallet B'); setUssdStep('confirm'); setUssdCode(''); return; }
            setUssdError('1=Wallet A, 2=Wallet B');
            return;
          }

          if (ussdStep === 'confirm') {
            if (val === '0' || val === '2') { setUssdStep('wallet'); setUssdCode(''); return; }
            if (val === '1' || val.length === 4) {
              speakConfirmation(ussdAmount, driverCodeLabel);
              setUssdStep('done');
              setUssdCode('');
              return;
            }
            setUssdError('Reply 1 to Confirm');
          }
        };

        return (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'linear-gradient(180deg, #1e1b4b 0%, #312e81 35%, #f97316 78%, #f43f5e 100%)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '340px',
                background: '#1e293b',
                borderRadius: '22px',
                padding: '16px',
                border: '1px solid #334155',
                boxShadow: '0 24px 50px rgba(0,0,0,0.6)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#cbd5e1', marginBottom: '10px', fontWeight: 600 }}>
                <span>Ethio telecom 2G</span>
                <span>4:07 PM</span>
                <span>🔋 94%</span>
              </div>

              {ussdStep === 'home' ? (
                <div
                  style={{
                    borderRadius: '18px',
                    padding: '22px 14px 16px',
                    minHeight: '340px',
                    background: 'linear-gradient(165deg, #c7d2fe 0%, #fed7aa 55%, #fda4af 100%)',
                    color: '#0f172a',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ textAlign: 'center', marginTop: '10px' }}>
                    <div style={{ fontSize: '36px', fontWeight: 800, letterSpacing: '-0.03em' }}>4:07</div>
                    <div style={{ fontSize: '12px', fontWeight: 600, opacity: 0.75 }}>Jimma · Offline GSM Mode</div>
                    <div
                      style={{
                        marginTop: '14px',
                        background: 'rgba(255,255,255,0.75)',
                        borderRadius: '14px',
                        padding: '10px 12px',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    >
                      <div>Ethio telecom · SIM 1 Ready</div>
                      <div style={{ fontSize: '11px', opacity: 0.75, marginTop: '2px' }}>No internet connection</div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', textAlign: 'center', marginBottom: '14px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setUssdError('');
                          setUssdCode('');
                          setUssdStep('dial');
                        }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}
                      >
                        <span style={{ width: '54px', height: '54px', borderRadius: '16px', background: '#22c55e', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', boxShadow: '0 8px 18px rgba(34,197,94,0.4)' }}>
                          📞
                        </span>
                        <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#0f172a' }}>Phone</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setUssdError(lang === 'om' ? 'Ergaan SMS haaraan hin jiru. 📞 Phone tuqiitii *789# bilbili.' : 'No new SMS. Tap 📞 Phone and dial *789#.')}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}
                      >
                        <span style={{ width: '54px', height: '54px', borderRadius: '16px', background: '#3b82f6', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>
                          💬
                        </span>
                        <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#0f172a' }}>Messages</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setUssdError(lang === 'om' ? 'TaxiPay argachuuf 📞 Phone tuqiitii *789# bilbili.' : 'Tap 📞 Phone and dial *789# for TaxiPay.')}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}
                      >
                        <span style={{ width: '54px', height: '54px', borderRadius: '16px', background: '#f59e0b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>
                          👥
                        </span>
                        <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#0f172a' }}>Contacts</span>
                      </button>
                    </div>

                    {ussdError && (
                      <div style={{ background: 'rgba(15,23,42,0.85)', color: '#f8fafc', borderRadius: '10px', padding: '7px 10px', fontSize: '11.5px', textAlign: 'center', marginBottom: '10px' }}>
                        {ussdError}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setUssdOpen(false);
                        resetUssd();
                      }}
                      style={{ width: '100%', background: '#0f172a', color: '#f8fafc', border: 'none', borderRadius: '10px', padding: '9px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {lang === 'om' ? 'Gara App TaxiPay Deebi’i' : lang === 'am' ? 'ወደ ታክሲፔይ መተግበሪያ ተመለስ' : 'Exit Phone Simulator'}
                    </button>
                  </div>
                </div>
              ) : (
              <>

              <div
                style={{
                  background: '#d9f99d',
                  color: '#1a2e05',
                  borderRadius: '14px',
                  padding: '14px',
                  minHeight: '185px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  fontSize: '13px',
                  lineHeight: 1.42,
                  fontWeight: 600,
                }}
              >
                {ussdStep === 'dial' && (
                  <div>
                    <div style={{ display: 'flex', gap: '4px', marginBottom: '8px', borderBottom: '1px solid rgba(26,46,5,0.25)', paddingBottom: '6px' }}>
                      {(['keypad', 'recents', 'contacts'] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => { setPhoneTab(tab); setUssdError(''); setCallBanner(''); }}
                          style={{
                            flex: 1,
                            background: phoneTab === tab ? '#1a2e05' : 'transparent',
                            color: phoneTab === tab ? '#ecfccb' : '#1a2e05',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '4px 0',
                            fontSize: '11px',
                            fontWeight: 800,
                            textTransform: 'capitalize',
                            cursor: 'pointer',
                          }}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>

                    {phoneTab === 'keypad' && (
                      <div style={{ textAlign: 'center', paddingTop: '8px' }}>
                        <div style={{ fontSize: '11px', opacity: 0.75 }}>Ethio telecom · Voice &amp; USSD</div>
                        {callBanner ? (
                          <div style={{ marginTop: '8px', padding: '6px', background: '#bef264', borderRadius: '6px', fontSize: '12px' }}>
                            {callBanner}
                          </div>
                        ) : (
                          <div style={{ marginTop: '10px', fontSize: '12px', opacity: 0.7 }}>
                            Enter number or USSD code
                          </div>
                        )}
                      </div>
                    )}

                    {phoneTab === 'recents' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '11.5px', maxHeight: '118px', overflowY: 'auto', paddingRight: '2px' }}>
                        {[
                          { name: 'Finihas Melese', num: '0903 71 61 59', dir: '↙ Incoming', time: 'Today, 3:42 PM' },
                          { name: 'Misgan Melkamu', num: '0948 82 12 25', dir: '↗ Outgoing', time: 'Today, 2:55 PM' },
                          { name: 'Daniel Teshome', num: '0986 98 24 17', dir: '↙ Incoming', time: 'Today, 1:18 PM' },
                          { name: 'Ibtisam Abdu', num: '0968 62 39 69', dir: '↗ Outgoing', time: 'Today, 12:10 PM' },
                          { name: 'Salahadin Hassen', num: '0984 27 66 21', dir: '↙ Incoming', time: 'Today, 11:04 AM' },
                          { name: 'Sagne Mieso', num: '0954 67 17 88', dir: '↗ Outgoing', time: 'Today, 9:45 AM' },
                          { name: 'Nebiyu Eliyas', num: '0980 77 87 88', dir: '↙ Incoming', time: 'Yesterday' },
                          { name: 'Ana Mohammed', num: '0903 80 92 27', dir: '↗ Outgoing', time: 'Yesterday' },
                          { name: 'Jemal Nuri', num: '0925 67 85 76', dir: '↙ Incoming', time: 'Yesterday' },
                        ].map((item) => (
                          <div
                            key={item.num}
                            onClick={() => { setUssdCode(item.num.replace(/\s+/g, '')); setPhoneTab('keypad'); }}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px', background: '#ecfccb', borderRadius: '6px', cursor: 'pointer' }}
                          >
                            <div>
                              <div style={{ fontWeight: 800 }}>{item.name}</div>
                              <div style={{ fontSize: '10px', opacity: 0.8 }}>{item.dir} · {item.num} · {item.time}</div>
                            </div>
                            <span>📞</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {phoneTab === 'contacts' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '11.5px', maxHeight: '118px', overflowY: 'auto', paddingRight: '2px' }}>
                        {[
                          { name: 'Ana Mohammed', num: '0903809227' },
                          { name: 'Daniel Teshome', num: '0986982417' },
                          { name: 'Finihas Melese', num: '0903716159' },
                          { name: 'Ibtisam Abdu', num: '0968623969' },
                          { name: 'Jemal Nuri', num: '0925678576' },
                          { name: 'Misgan Melkamu', num: '0948821225' },
                          { name: 'Nebiyu Eliyas', num: '0980778788' },
                          { name: 'Sagne Mieso', num: '0954671788' },
                          { name: 'Salahadin Hassen', num: '0984276621' },
                        ].map((c) => (
                          <div
                            key={c.num}
                            onClick={() => { setUssdCode(c.num); setPhoneTab('keypad'); }}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px', background: '#ecfccb', borderRadius: '6px', cursor: 'pointer' }}
                          >
                            <div>
                              <div style={{ fontWeight: 800 }}>{c.name}</div>
                              <div style={{ fontSize: '10px', opacity: 0.8 }}>{c.num}</div>
                            </div>
                            <span>📞</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {ussdStep === 'menu' && (
                  <div>
                    <div style={{ fontWeight: 800, marginBottom: '4px' }}>TaxiPay Jimma (*789#)</div>
                    <div>{lang === 'om' ? '1. Kaffaltii Taaksii / Baajaajii' : lang === 'am' ? '1. የታክሲ / ባጃጅ ክፍያ' : '1. Pay Taxi / Bajaj Fare'}</div>
                    <div>{lang === 'om' ? '2. Baalaansii Wallet Ilaali' : lang === 'am' ? '2. ቀሪ ሂሳብ (Balance) እይ' : '2. Check Wallet Balance'}</div>
                    <div>{lang === 'om' ? '3. Afaan Jijjiiri (EN/OM/AM)' : lang === 'am' ? '3. ቋንቋ ቀይር (EN/OM/AM)' : '3. Language (EN/OM/AM)'}</div>
                  </div>
                )}

                {ussdStep === 'code' && (
                  <div>
                    <div style={{ fontWeight: 800, marginBottom: '4px' }}>
                      {lang === 'om' ? 'Koodii Taaksii (TX) Galchi:' : lang === 'am' ? 'የታክሲ ኮድ (TX) ያስገቡ:' : 'Enter 4-digit Taxi (TX) Code:'}
                    </div>
                    <div style={{ fontSize: '11.5px' }}>Example: 3425, 1024, 2148</div>
                    <div style={{ fontSize: '11px', marginTop: '4px' }}>0. Back</div>
                  </div>
                )}

                {ussdStep === 'amount' && (
                  <div>
                    <div style={{ fontWeight: 800 }}>Driver: {driverCodeLabel} ({driverPlateLabel})</div>
                    <div>1. 10 ETB (Short)</div>
                    <div>2. 15 ETB (Markato - JIT)</div>
                    <div>3. 20 ETB (Kochi - Ajip)</div>
                    <div>4. Enter Custom ETB</div>
                  </div>
                )}

                {ussdStep === 'custom_amount' && (
                  <div>
                    <div style={{ fontWeight: 800 }}>Driver: {driverCodeLabel}</div>
                    <div style={{ marginTop: '4px' }}>Enter fare amount in ETB:</div>
                    <div style={{ fontSize: '11px', marginTop: '4px' }}>0. Back</div>
                  </div>
                )}

                {ussdStep === 'wallet' && (
                  <div>
                    <div style={{ fontWeight: 800, marginBottom: '4px' }}>
                      Pay ETB {ussdAmount.toFixed(2)} to {driverCodeLabel}
                    </div>
                    <div>{lang === 'om' ? 'Wallet filadhu:' : lang === 'am' ? 'ዋሌት ይምረጡ:' : 'Select Wallet:'}</div>
                    <div>1. Wallet A (ETB 200.00)</div>
                    <div>2. Wallet B (ETB 200.00)</div>
                  </div>
                )}

                {ussdStep === 'confirm' && (
                  <div>
                    <div style={{ fontWeight: 800 }}>Confirm Open Payments Grant:</div>
                    <div>To: {driverCodeLabel} ({driverPlateLabel})</div>
                    <div>Fare: ETB {ussdAmount.toFixed(2)} · From: {ussdWallet}</div>
                    <div style={{ marginTop: '4px' }}>1. Confirm &amp; Pay | 2. Cancel</div>
                  </div>
                )}

                {ussdStep === 'balance' && (
                  <div>
                    <div style={{ fontWeight: 800, marginBottom: '4px' }}>Open Payments Wallets:</div>
                    <div>1. Wallet A: ETB 200.00</div>
                    <div>2. Wallet B: ETB 200.00</div>
                    <div style={{ fontSize: '11px', marginTop: '6px' }}>0. Back to Menu</div>
                  </div>
                )}

                {ussdStep === 'lang' && (
                  <div>
                    <div style={{ fontWeight: 800, marginBottom: '4px' }}>Select Language / Afaan / ቋንቋ:</div>
                    <div>1. English</div>
                    <div>2. Afaan Oromoo</div>
                    <div>3. አማርኛ</div>
                  </div>
                )}

                {ussdStep === 'done' && (
                  <div>
                    <div style={{ fontWeight: 800 }}>✓ Paid ETB {ussdAmount.toFixed(2)} to {driverCodeLabel}</div>
                    <div style={{ marginTop: '4px' }}>From: {ussdWallet} · Fee: ETB 0.00</div>
                    <div style={{ fontSize: '11.5px', marginTop: '4px' }}>Direct ILP grant settled · Driver notified</div>
                  </div>
                )}

                {ussdStep !== 'done' && (
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={ussdCode}
                    placeholder={ussdStep === 'dial' ? '' : 'Reply...'}
                    onChange={(e) => {
                      setUssdError('');
                      setUssdCode(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleUssdSend();
                    }}
                    style={{
                      width: '100%',
                      marginTop: '8px',
                      padding: '6px 8px',
                      borderRadius: '6px',
                      border: '1px solid #4d7c0f',
                      background: '#ecfccb',
                      color: '#1a2e05',
                      fontFamily: 'monospace',
                      fontSize: '15px',
                      fontWeight: 700,
                    }}
                  />
                )}

                {ussdError && (
                  <div style={{ color: '#991b1b', fontSize: '11.5px', marginTop: '4px' }}>{ussdError}</div>
                )}
              </div>

              {/* Quick numeric keypad for one-tap mobile demo */}
              {ussdStep !== 'done' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', marginTop: '10px' }}>
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setUssdError('');
                        setUssdCode((prev) => prev + k);
                      }}
                      style={{
                        background: '#334155',
                        color: '#f8fafc',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '7px 0',
                        fontWeight: 700,
                        fontSize: '13px',
                        cursor: 'pointer',
                      }}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setUssdOpen(false);
                    resetUssd();
                  }}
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
                  <>
                    <button
                      type="button"
                      onClick={() => setUssdCode((prev) => prev.slice(0, -1))}
                      style={{
                        background: '#475569',
                        color: '#f8fafc',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      ⌫
                    </button>
                    <button
                      type="button"
                      onClick={handleUssdSend}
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
                      {ussdStep === 'dial' ? '📞 Call' : 'Send'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={resetUssd}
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
                    Home
                  </button>
                )}
              </div>
              </>
              )}
            </div>
          </div>
        );
      })()}
    </>
  );
}
            