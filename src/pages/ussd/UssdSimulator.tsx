import { useState } from 'react'
import { useAppState, upsertTransaction } from '../../lib/store'
import { EXAMPLE_DRIVERS } from '../../lib/domain'
import { newRef } from '../../lib/paymentFlow'
import { Link } from '../../lib/router'

type Step = 'dial' | 'code' | 'amount' | 'confirm' | 'done'

export function UssdSimulator() {
  const { registered } = useAppState()
  const drivers = [...registered, ...EXAMPLE_DRIVERS]
  const [step, setStep] = useState<Step>('dial')
  const [dialInput, setDialInput] = useState('*889#')
  const [codeInput, setCodeInput] = useState(drivers[0]?.code ?? '1024')
  const [amountBirr, setAmountBirr] = useState('15')
  const [pinInput, setPinInput] = useState('')
  const [error, setError] = useState('')
  const [receiptRef, setReceiptRef] = useState('')
  const [submittedKey, setSubmittedKey] = useState<string | null>(null)

  const selectedDriver =
    drivers.find((d) => d.code.trim() === codeInput.trim()) ?? drivers[0]

  const pressKey = (k: string) => {
    setError('')
    if (step === 'dial') setDialInput((v) => (v.length < 12 ? v + k : v))
    if (step === 'code') setCodeInput((v) => (v.length < 6 ? v + k : v))
    if (step === 'amount') setAmountBirr((v) => (v.length < 4 ? v + k : v))
    if (step === 'confirm') setPinInput((v) => (v.length < 4 ? v + k : v))
  }

  const handleSend = () => {
    setError('')
    if (step === 'dial') {
      if (!dialInput.startsWith('*889') || !dialInput.endsWith('#')) {
        setError('MMI error: Dial *889# to launch TaxiPay USSD.')
        return
      }
      setStep('code')
      return
    }
    if (step === 'code') {
      if (!selectedDriver) {
        setError('Driver code not found. Try 1024.')
        return
      }
      setStep('amount')
      return
    }
    if (step === 'amount') {
      const val = Number(amountBirr)
      if (!Number.isFinite(val) || val <= 0 || val > 5000) {
        setError('Enter valid fare (1 - 5000 ETB).')
        return
      }
      setStep('confirm')
      return
    }
    if (step === 'confirm') {
      if (pinInput.length < 4) {
        setError('Enter 4-digit Telebirr / CBE Birr PIN.')
        return
      }
      const idempKey = `ussd-${selectedDriver.id}-${amountBirr}-${pinInput}`
      if (submittedKey === idempKey) return
      setSubmittedKey(idempKey)

      const minor = Math.round(Number(amountBirr) * 100)
      const ref = newRef().replace('TP-SIM', 'TP-USSD')
      upsertTransaction({
        id: idempKey,
        ref,
        driverId: selectedDriver.id,
        driverName: selectedDriver.name,
        plate: selectedDriver.plate,
        receiveMinor: minor,
        feeMinor: 0,
        debitMinor: minor,
        senderWallet: 'USSD *889# (Feature Phone)',
        status: 'completed',
        createdAt: Date.now(),
        simulated: true,
        example: false,
      })
      setReceiptRef(ref)
      setStep('done')
    }
  }

  const resetSession = () => {
    setDialInput('*889#')
    setPinInput('')
    setError('')
    setSubmittedKey(null)
    setStep('dial')
  }

  return (
    <main style={{ minHeight: '100vh', background: '#0f172a', color: '#f8fafc', padding: '20px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: '100%', maxWidth: 380, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Link to="/" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: 14 }}>← Back to TaxiPay</Link>
        <span style={{ fontSize: 12, background: '#1e293b', padding: '4px 10px', borderRadius: 999, color: '#38bdf8' }}>2G / USSD Gateway</span>
      </div>

      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, textAlign: 'center' }}>Feature-Phone USSD Simulator</h1>
      <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 18, textAlign: 'center' }}>Zero-data Interledger settlement for non-smartphone riders in Jimma</p>

      {/* Nokia-style Handset Frame */}
      <div style={{ width: '100%', maxWidth: 320, background: '#1e293b', borderRadius: 28, padding: 18, border: '2px solid #334155', boxShadow: '0 20px 40px rgba(0,0,0,0.45)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8', marginBottom: 8 }}>
          <span>ethio telecom ▐▐▐</span>
          <span>USSD *889#</span>
          <span>🔋 94%</span>
        </div>

        {/* LCD Screen */}
        <div style={{ background: '#d9f99d', color: '#1a2e05', borderRadius: 12, padding: 14, minHeight: 165, fontFamily: 'monospace', fontSize: 13, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '2px solid #365314' }}>
          {step === 'dial' && (
            <div>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>USSD DIALER</div>
              <div>Dial TaxiPay shortcode to pay without internet:</div>
              <div style={{ marginTop: 10, padding: '6px 8px', background: '#ecfccb', border: '1px solid #4d7c0f', fontSize: 16, fontWeight: 700 }}>{dialInput || '_'}</div>
            </div>
          )}

          {step === 'code' && (
            <div>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>TaxiPay Jimma (*889#)</div>
              <div>Enter Driver 4-Digit Sticker Code:</div>
              <div style={{ marginTop: 8, padding: '4px 8px', background: '#ecfccb', border: '1px solid #4d7c0f', fontSize: 15, fontWeight: 700 }}>{codeInput || '_'}</div>
              <div style={{ fontSize: 11, marginTop: 6 }}>Available: {drivers.slice(0, 3).map((d) => `${d.code} (${d.name.split(' ')[0]})`).join(', ')}</div>
            </div>
          )}

          {step === 'amount' && selectedDriver && (
            <div>
              <div style={{ fontWeight: 700 }}>Driver: {selectedDriver.name}</div>
              <div style={{ fontSize: 11 }}>Plate: {selectedDriver.plate}</div>
              <div style={{ marginTop: 6 }}>Enter Fare (ETB):</div>
              <div style={{ marginTop: 4, padding: '4px 8px', background: '#ecfccb', border: '1px solid #4d7c0f', fontSize: 15, fontWeight: 700 }}>{amountBirr || '0'} ETB</div>
              <div style={{ fontSize: 11, marginTop: 4 }}>Presets: 10 (Campus) | 15 (Merkato) | 25 (Bishishe)</div>
            </div>
          )}

          {step === 'confirm' && selectedDriver && (
            <div>
              <div style={{ fontWeight: 700 }}>Confirm Interledger Pay</div>
              <div>To: {selectedDriver.name} ({selectedDriver.code})</div>
              <div>Amount: {amountBirr}.00 ETB (Fee: 0.00)</div>
              <div style={{ marginTop: 6 }}>Enter 4-digit PIN: {'*'.repeat(pinInput.length) || '____'}</div>
            </div>
          )}

          {step === 'done' && selectedDriver && (
            <div>
              <div style={{ fontWeight: 700 }}>✓ PAID {amountBirr}.00 ETB</div>
              <div>Driver: {selectedDriver.name}</div>
              <div>Ref: {receiptRef}</div>
              <div style={{ fontSize: 11, marginTop: 6 }}>Synced to TaxiPay ledger. Driver notified via SMS & live dashboard.</div>
            </div>
          )}

          {error && <div style={{ color: '#991b1b', fontWeight: 700, fontSize: 11, marginTop: 6 }}>{error}</div>}
        </div>

        {/* Soft Keys */}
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
            onClick={() => {
              setError('')
              if (step === 'dial') setDialInput((v) => v.slice(0, -1))
              else if (step === 'code') setCodeInput((v) => v.slice(0, -1))
              else if (step === 'amount') setAmountBirr((v) => v.slice(0, -1))
              else if (step === 'confirm') setPinInput((v) => v.slice(0, -1))
              else resetSession()
            }}
            style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 0', fontWeight: 700, cursor: 'pointer' }}
          >
            {step === 'done' ? 'Exit' : 'Clear'}
          </button>
        </div>

        {/* T9 Keypad */}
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
    </main>
  )
}
