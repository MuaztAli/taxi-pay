import { useState } from 'react'
import { useAppState, upsertTransaction } from '../../lib/store'
import { EXAMPLE_DRIVERS } from '../../lib/domain'
import { newRef, getWalletBalances } from '../../lib/paymentFlow'
import { Link } from '../../lib/router'

type Step =
  | 'dial'
  | 'menu'
  | 'code'
  | 'amount'
  | 'custom_amount'
  | 'wallet'
  | 'confirm'
  | 'balance'
  | 'trips'
  | 'lang'
  | 'done'

type UssdLang = 'en' | 'om' | 'am'

const COPY: Record<
  UssdLang,
  {
    header: string
    sub: string
    menuTitle: string
    m1: string
    m2: string
    m3: string
    m4: string
    enterOption: string
    enterTx: string
    driverLabel: string
    chooseFare: string
    f1: string
    f2: string
    f3: string
    f4: string
    enterCustom: string
    selectWallet: string
    confirmTitle: string
    toLabel: string
    fareLabel: string
    fromLabel: string
    enterPin: string
    paidTitle: string
    remLabel: string
    balTitle: string
    tripsTitle: string
    noTrips: string
    backHint: string
    langTitle: string
    invalidOpt: string
    notFound: string
    badAmount: string
    lowBal: string
    badPin: string
  }
> = {
  en: {
    header: 'Feature-Phone USSD Simulator',
    sub: 'Offline USSD flow simulation (Interledger pilot design)',
    menuTitle: 'TaxiPay Jimma (*789#)',
    m1: '1. Pay Taxi / Bajaj Fare',
    m2: '2. Check Wallet Balance',
    m3: '3. Recent Trips',
    m4: '4. Change Language (EN/OM/AM)',
    enterOption: 'Reply with option number:',
    enterTx: 'Enter 4-digit Taxi Code (e.g. 1024):',
    driverLabel: 'Driver',
    chooseFare: 'Select fare or 4 for custom:',
    f1: '1. ETB 10.00 (Short)',
    f2: '2. ETB 15.00 (Markato - JIT)',
    f3: '3. ETB 20.00 (Kochi - Ajip)',
    f4: '4. Custom Amount (ETB)',
    enterCustom: 'Enter fare amount in ETB (1-5000):',
    selectWallet: 'Select Open Payments Wallet:',
    confirmTitle: 'Confirm Open Payments Grant:',
    toLabel: 'To',
    fareLabel: 'Fare',
    fromLabel: 'From',
    enterPin: 'Enter 4-digit Wallet PIN:',
    paidTitle: 'Payment Completed (Simulated)',
    remLabel: 'Remaining',
    balTitle: 'Non-Custodial Wallet Balances:',
    tripsTitle: 'Recent Completed Trips:',
    noTrips: 'No trips recorded yet.',
    backHint: '0. Back to Main Menu',
    langTitle: 'Select Language / Afaan / ቋንቋ:',
    invalidOpt: 'Invalid option. Try again.',
    notFound: 'Taxi code not found. Try 1024.',
    badAmount: 'Enter valid fare (1 - 5000 ETB).',
    lowBal: 'Insufficient wallet balance.',
    badPin: 'Enter 4-digit PIN (e.g. 1234).',
  },
  om: {
    header: 'USSD Bilbila Idilee (*789#)',
    sub: 'Kaffaltii Interledger interneetii malee',
    menuTitle: 'TaxiPay Jimmaa (*789#)',
    m1: '1. Kaffaltii Taaksii / Baajaajii',
    m2: '2. Baalaansii Wallet Ilaali',
    m3: '3. Seenaa Imala Dhihoo',
    m4: '4. Afaan Jijjiiri (EN/OM/AM)',
    enterOption: 'Lakkoofsa filannoo galchi:',
    enterTx: 'Koodii Taaksii dijiitii 4 galchi (fkn 1024):',
    driverLabel: 'Konkolaachisaa',
    chooseFare: 'Gatii filadhu ykn 4 tuqi:',
    f1: '1. ETB 10.00 (Gabaabaa)',
    f2: '2. ETB 15.00 (Markaatoo - JIT)',
    f3: '3. ETB 20.00 (Koochii - Ajip)',
    f4: '4. Gatii biraa galchi (ETB)',
    enterCustom: 'Gatii ETB galchi (1-5000):',
    selectWallet: 'Wallet ittiin kaffaltu filadhu:',
    confirmTitle: 'Kaffaltii Mirkaneessi:',
    toLabel: 'Gara',
    fareLabel: 'Gatii',
    fromLabel: 'Irraa',
    enterPin: 'PIN dijiitii 4 galchi:',
    paidTitle: 'Kaffaltiin Xumurameera!',
    remLabel: 'Kan hafe',
    balTitle: 'Baalaansii Wallet Kee:',
    tripsTitle: 'Imalawwan Dhihoo:',
    noTrips: 'Imalli galmaa’e hin jiru.',
    backHint: '0. Gara Menu Jalqabaatti',
    langTitle: 'Afaan Filadhu:',
    invalidOpt: 'Filannoo dogoggoraa. Irra deebi’i.',
    notFound: 'Koodiin taaksii hin argamne. 1024 yaali.',
    badAmount: 'Gatii sirrii galchi (1 - 5000 ETB).',
    lowBal: 'Baalaansiin wallet hin gahu.',
    badPin: 'PIN dijiitii 4 galchi (fkn 1234).',
  },
  am: {
    header: 'የUSSD ሲሙሌተር (*789#)',
    sub: 'ያለ ኢንተርኔት ፈጣን የታክሲ ክፍያ',
    menuTitle: 'ታክሲፔይ ጅማ (*789#)',
    m1: '1. የታክሲ / ባጃጅ ሂሳብ ክፈል',
    m2: '2. ቀሪ ሂሳብ (Balance) እይ',
    m3: '3. የቅርብ ጊዜ ጉዞዎች',
    m4: '4. ቋንቋ ቀይር (EN/OM/AM)',
    enterOption: 'ምርጫዎን ያስገቡ:',
    enterTx: 'ባለ 4-አሃዝ የታክሲ ኮድ ያስገቡ (ለምሳሌ 1024):',
    driverLabel: 'ሹፌር',
    chooseFare: 'ታሪፍ ይምረጡ ወይም 4 ይጫኑ:',
    f1: '1. ETB 10.00 (አጭር ጉዞ)',
    f2: '2. ETB 15.00 (መርካቶ - JIT)',
    f3: '3. ETB 20.00 (ኮቺ - አጂፕ)',
    f4: '4. ሌላ መጠን ያስገቡ (ETB)',
    enterCustom: 'የብር መጠን ያስገቡ (1-5000):',
    selectWallet: 'መክፈያ ዋሌት ይምረጡ:',
    confirmTitle: 'ክፍያውን ያረጋግጡ:',
    toLabel: 'ለ',
    fareLabel: 'መጠን',
    fromLabel: 'ከ',
    enterPin: 'ባለ 4-አሃዝ PIN ያስገቡ:',
    paidTitle: 'ክፍያው ተጠናቋል!',
    remLabel: 'ቀሪ ሂሳብ',
    balTitle: 'የዋሌት ቀሪ ሂሳብ:',
    tripsTitle: 'የቅርብ ጊዜ ጉዞዎች:',
    noTrips: 'ምንም የተመዘገበ ጉዞ የለም።',
    backHint: '0. ወደ ዋናው ማውጫ ተመለስ',
    langTitle: 'ቋንቋ ይምረጡ:',
    invalidOpt: 'የተሳሳተ ምርጫ። እንደገና ይሞክሩ።',
    notFound: 'የታክሲ ኮድ አልተገኘም። 1024 ይሞክሩ።',
    badAmount: 'ትክክለኛ መጠን ያስገቡ (1 - 5000 ETB)።',
    lowBal: 'በቂ ቀሪ ሂሳብ የለም።',
    badPin: 'ባለ 4-አሃዝ PIN ያስገቡ (1234)።',
  },
}

export function UssdSimulator() {
  const state = useAppState()
  const drivers = [...state.registered, ...EXAMPLE_DRIVERS]
  const balances = getWalletBalances(state.transactions)

  const [lang, setLang] = useState<UssdLang>('en')
  const [step, setStep] = useState<Step>('dial')
  const [input, setInput] = useState('*789#')
  const [selectedCode, setSelectedCode] = useState(drivers[0]?.code ?? '1024')
  const [amountBirr, setAmountBirr] = useState('15')
  const [walletId, setWalletId] = useState<'wallet-a' | 'wallet-b'>('wallet-a')
  const [error, setError] = useState('')
  const [receiptRef, setReceiptRef] = useState('')
  const [submittedKey, setSubmittedKey] = useState<string | null>(null)

  const t = COPY[lang]
  const selectedDriver =
    drivers.find((d) => d.code.trim() === selectedCode.trim()) ?? drivers[0]
  const walletLabel = walletId === 'wallet-b' ? 'Wallet B' : 'Wallet A'
  const currentBalMinor = balances[walletId] ?? 20000

  const goStep = (next: Step, nextInput = '') => {
    setError('')
    setInput(nextInput)
    setStep(next)
  }

  const pressKey = (k: string) => {
    setError('')
    const maxLen = step === 'dial' ? 16 : step === 'code' ? 6 : step === 'custom_amount' ? 4 : step === 'confirm' ? 4 : 2
    setInput((v) => (v.length < maxLen ? v + k : v))
  }

  const handleClear = () => {
    setError('')
    if (input.length > 0) {
      setInput((v) => v.slice(0, -1))
    } else {
      resetSession()
    }
  }

  const resetSession = () => {
    setError('')
    setSubmittedKey(null)
    setInput('*789#')
    setStep('dial')
  }

  const completePayment = (fareBirr: number, pin: string) => {
    const minor = Math.round(fareBirr * 100)
    if (minor > currentBalMinor) {
      setError(t.lowBal)
      return
    }
    const idempKey = `ussd-${selectedDriver.id}-${fareBirr}-${walletId}-${pin}`
    if (submittedKey === idempKey) return
    setSubmittedKey(idempKey)

    const ref = newRef()
    upsertTransaction({
      id: `tx-ussd-${Date.now()}`,
      ref,
      driverId: selectedDriver.id,
      driverName: selectedDriver.name,
      plate: selectedDriver.plate,
      receiveMinor: minor,
      debitMinor: minor,
      feeMinor: 0,
      senderWallet: `USSD *789# (${walletLabel})`,
      status: 'completed',
      createdAt: Date.now(),
      simulated: true,
      example: false,
    })
    setReceiptRef(ref)
    goStep('done', '')
  }

  const handleSend = () => {
    setError('')
    const val = input.trim()

    if (step === 'dial') {
      if (val === '*789#') {
        goStep('menu', '')
        return
      }
      // Shortcut *789*CODE*AMOUNT#
      const m = val.match(/^\*789\*(\d{3,6})\*(\d{1,4})#$/)
      if (m) {
        const found = drivers.find((d) => d.code.trim() === m[1])
        if (!found) {
          setError(t.notFound)
          return
        }
        setSelectedCode(found.code)
        setAmountBirr(m[2])
        goStep('wallet', '')
        return
      }
      setError('MMI error: Dial *789# to open TaxiPay USSD.')
      return
    }

    if (step === 'menu') {
      if (val === '1') return goStep('code', '')
      if (val === '2') return goStep('balance', '')
      if (val === '3') return goStep('trips', '')
      if (val === '4') return goStep('lang', '')
      setError(t.invalidOpt)
      return
    }

    if (step === 'balance' || step === 'trips') {
      if (val === '0') return goStep('menu', '')
      setError(t.invalidOpt)
      return
    }

    if (step === 'lang') {
      if (val === '1') {
        setLang('en')
        return goStep('menu', '')
      }
      if (val === '2') {
        setLang('om')
        return goStep('menu', '')
      }
      if (val === '3') {
        setLang('am')
        return goStep('menu', '')
      }
      if (val === '0') return goStep('menu', '')
      setError(t.invalidOpt)
      return
    }

    if (step === 'code') {
      if (val === '0') return goStep('menu', '')
      const found = drivers.find((d) => d.code.trim() === val)
      if (!found) {
        setError(t.notFound)
        return
      }
      setSelectedCode(found.code)
      goStep('amount', '')
      return
    }

    if (step === 'amount') {
      if (val === '0') return goStep('code', '')
      if (val === '1') {
        setAmountBirr('10')
        return goStep('wallet', '')
      }
      if (val === '2') {
        setAmountBirr('15')
        return goStep('wallet', '')
      }
      if (val === '3') {
        setAmountBirr('20')
        return goStep('wallet', '')
      }
      if (val === '4') {
        return goStep('custom_amount', '')
      }
      setError(t.invalidOpt)
      return
    }

    if (step === 'custom_amount') {
      if (val === '0') return goStep('amount', '')
      const num = Number(val)
      if (!Number.isFinite(num) || num <= 0 || num > 5000) {
        setError(t.badAmount)
        return
      }
      setAmountBirr(String(num))
      goStep('wallet', '')
      return
    }

    if (step === 'wallet') {
      if (val === '0') return goStep('amount', '')
      if (val === '1') {
        setWalletId('wallet-a')
        return goStep('confirm', '')
      }
      if (val === '2') {
        setWalletId('wallet-b')
        return goStep('confirm', '')
      }
      setError(t.invalidOpt)
      return
    }

    if (step === 'confirm') {
      if (val === '0') return goStep('wallet', '')
      if (val.length < 4) {
        setError(t.badPin)
        return
      }
      completePayment(Number(amountBirr), val)
    }
  }

  const recentTrips = state.transactions.filter((tx) => !tx.example).slice(0, 3)

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#f8fafc', padding: '20px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: '100%', maxWidth: 380, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <Link to="/" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: 14 }}>← Back to TaxiPay</Link>
        <span style={{ fontSize: 12, background: '#1e293b', padding: '4px 10px', borderRadius: 999, color: '#38bdf8' }}>*789# USSD</span>
      </div>

      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, textAlign: 'center' }}>{t.header}</h1>
      <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 18, textAlign: 'center' }}>{t.sub}</p>

      {/* Nokia-style Handset Frame */}
      <div style={{ width: '100%', maxWidth: 320, background: '#1e293b', borderRadius: 28, padding: 18, border: '2px solid #334155', boxShadow: '0 20px 40px rgba(0,0,0,0.45)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8', marginBottom: 8 }}>
          <span>Ethio Telecom 2G</span>
          <span>USSD *789#</span>
          <span>🔋 94%</span>
        </div>

        {/* LCD Screen */}
        <div style={{ background: '#9db99d', color: '#1a2e05', borderRadius: 12, padding: 14, minHeight: 195, fontFamily: 'monospace', fontSize: 12.5, lineHeight: 1.4, border: '2px solid #6b856b', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            {step === 'dial' && (
              <>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>{t.menuTitle}</div>
                <div>Dial *789# and press Send / OK to open interactive menu.</div>
                <div style={{ marginTop: 10, padding: '6px 8px', background: '#8ca88c', border: '1px solid #6b856b', fontSize: 17, fontWeight: 700 }}>
                  {input || ' '}
                </div>
              </>
            )}

            {step === 'menu' && (
              <>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{t.menuTitle}</div>
                <div>{t.m1}</div>
                <div>{t.m2}</div>
                <div>{t.m3}</div>
                <div>{t.m4}</div>
                <div style={{ marginTop: 6, fontSize: 11 }}>{t.enterOption}</div>
              </>
            )}

            {step === 'code' && (
              <>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{t.m1}</div>
                <div>{t.enterTx}</div>
                <div style={{ fontSize: 11, marginTop: 6 }}>
                  Demo TX: {drivers.slice(0, 3).map((d) => `${d.code}`).join(', ')}
                </div>
                <div style={{ fontSize: 11, marginTop: 4 }}>{t.backHint}</div>
              </>
            )}

            {step === 'amount' && selectedDriver && (
              <>
                <div style={{ fontWeight: 700 }}>{t.driverLabel}: {selectedDriver.name}</div>
                <div style={{ fontSize: 11, marginBottom: 4 }}>Plate: {selectedDriver.plate} (TX-{selectedDriver.code})</div>
                <div>{t.f1}</div>
                <div>{t.f2}</div>
                <div>{t.f3}</div>
                <div>{t.f4}</div>
              </>
            )}

            {step === 'custom_amount' && selectedDriver && (
              <>
                <div style={{ fontWeight: 700 }}>{t.driverLabel}: {selectedDriver.name}</div>
                <div style={{ marginTop: 6 }}>{t.enterCustom}</div>
                <div style={{ fontSize: 11, marginTop: 6 }}>{t.backHint}</div>
              </>
            )}

            {step === 'wallet' && selectedDriver && (
              <>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  {t.toLabel}: {selectedDriver.name} · ETB {Number(amountBirr).toFixed(2)}
                </div>
                <div style={{ marginBottom: 4 }}>{t.selectWallet}</div>
                <div>1. Wallet A (ETB {((balances['wallet-a'] ?? 20000) / 100).toFixed(2)})</div>
                <div>2. Wallet B (ETB {((balances['wallet-b'] ?? 20000) / 100).toFixed(2)})</div>
                <div style={{ fontSize: 11, marginTop: 6 }}>{t.backHint}</div>
              </>
            )}

            {step === 'confirm' && selectedDriver && (
              <>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{t.confirmTitle}</div>
                <div>{t.toLabel}: {selectedDriver.name} ({selectedDriver.plate})</div>
                <div>{t.fareLabel}: ETB {Number(amountBirr).toFixed(2)}</div>
                <div>{t.fromLabel}: {walletLabel}</div>
                <div style={{ marginTop: 6 }}>{t.enterPin}</div>
              </>
            )}

            {step === 'balance' && (
              <>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>{t.balTitle}</div>
                <div>1. Wallet A: ETB {((balances['wallet-a'] ?? 20000) / 100).toFixed(2)}</div>
                <div>2. Wallet B: ETB {((balances['wallet-b'] ?? 20000) / 100).toFixed(2)}</div>
                <div style={{ marginTop: 8, fontSize: 11 }}>{t.backHint}</div>
              </>
            )}

            {step === 'trips' && (
              <>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{t.tripsTitle}</div>
                {recentTrips.length === 0 ? (
                  <div>{t.noTrips}</div>
                ) : (
                  recentTrips.map((tx) => (
                    <div key={tx.id} style={{ fontSize: 11.5 }}>
                      • {tx.driverName}: ETB {(tx.debitMinor / 100).toFixed(2)} ({tx.ref})
                    </div>
                  ))
                )}
                <div style={{ marginTop: 8, fontSize: 11 }}>{t.backHint}</div>
              </>
            )}

            {step === 'lang' && (
              <>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>{t.langTitle}</div>
                <div>1. English</div>
                <div>2. Afaan Oromoo</div>
                <div>3. አማርኛ</div>
                <div style={{ marginTop: 8, fontSize: 11 }}>{t.backHint}</div>
              </>
            )}

            {step === 'done' && selectedDriver && (
              <>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>✓ {t.paidTitle}</div>
                <div>{t.toLabel}: {selectedDriver.name}</div>
                <div>{t.fareLabel}: ETB {Number(amountBirr).toFixed(2)}</div>
                <div>Ref: {receiptRef}</div>
                <div style={{ marginTop: 4, fontWeight: 700 }}>
                  {t.remLabel} ({walletLabel}): ETB {((balances[walletId] ?? 20000) / 100).toFixed(2)}
                </div>
              </>
            )}
          </div>

          {/* Reply Input Box inside LCD */}
          {step !== 'dial' && step !== 'done' && (
            <div style={{ marginTop: 8, padding: '4px 8px', background: '#8ca88c', border: '1px solid #6b856b', fontSize: 15, fontWeight: 700 }}>
              {step === 'confirm' ? '*'.repeat(input.length) || ' ' : input || ' '}
            </div>
          )}

          {error && (
            <div style={{ marginTop: 6, color: '#7f1d1d', fontWeight: 700, fontSize: 11.5 }}>
              {error}
            </div>
          )}
        </div>

        {/* Call / Clear Softkeys */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
          <button
            type="button"
            onClick={step === 'done' ? resetSession : handleSend}
            style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 0', fontWeight: 700, cursor: 'pointer' }}
          >
            {step === 'done' ? 'New USSD' : 'Send / OK'}
          </button>
          <button
            type="button"
            onClick={step === 'done' ? resetSession : handleClear}
            style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 0', fontWeight: 700, cursor: 'pointer' }}
          >
            {step === 'done' ? 'Exit' : 'Clear'}
          </button>
        </div>

        {/* 12-Key Keypad */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 12 }}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => pressKey(k)}
              style={{ background: '#334155', color: '#f8fafc', border: '1px solid #475569', borderRadius: 10, padding: '10px 0', fontSize: 16, fontWeight: 700, cursor: 'pointer' }}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
