import { useRef, useState, type FormEvent } from 'react'
import { fmt, useT } from '../../i18n'
import { isEthiopianMobile, isPlausiblePlate, normaliseWalletAddress, taxiIdFromPlate, type VehicleType } from '../../lib/domain'
import { navigate } from '../../lib/router'
import { allDrivers, getState, registerDriver } from '../../lib/store'
import { ActionBar, AppBar, AppScreen, toast } from '../../components/chrome'
import { Icon } from '../../components/Icon'
import { Button, Checkbox, Segmented, TextField } from '../../components/ui'

type Form = { name: string; phone: string; vehicle: VehicleType; plate: string; route: string; wallet: string; agree: boolean }
type Errors = Partial<Record<keyof Form, string>>

export function RegisterPage() {
  const t = useT()
  const [f, setF] = useState<Form>({ name: '', phone: '', vehicle: 'minibus', plate: '', route: '', wallet: '', agree: false })
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)
  const summaryRef = useRef<HTMLDivElement>(null)

  const validate = (v: Form): Errors => {
    const e: Errors = {}
    if (v.name.trim().length < 2) e.name = t.register.errName
    if (!isEthiopianMobile(v.phone)) e.phone = t.register.errPhone
    if (!isPlausiblePlate(v.plate)) e.plate = t.register.errPlate
    if (!normaliseWalletAddress(v.wallet)) e.wallet = t.register.errWallet
    if (!v.agree) e.agree = t.register.errAgree
    return e
  }

  const set = <K extends keyof Form>(k: K, val: Form[K]) => {
    const next = { ...f, [k]: val }
    setF(next)
    if (submitted) setErrors(validate(next))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    const errs = validate(f)
    setErrors(errs)
    if (Object.keys(errs).length) {
      requestAnimationFrame(() => summaryRef.current?.focus())
      return
    }
    const plate = f.plate.trim().toUpperCase()
    const others = allDrivers(getState()).filter((d) => d.example || d.plate !== plate)
    const { id, code } = taxiIdFromPlate(plate, others.map((d) => d.id))
    registerDriver({
      id, code,
      name: f.name.trim(),
      phone: f.phone.replace(/[\s-]/g, ''),
      vehicle: f.vehicle,
      plate,
      route: f.route.trim() || undefined,
      walletAddress: normaliseWalletAddress(f.wallet)!,
      example: false,
    })
    toast(t.qr.title, 'success')
    navigate('/driver/qr')
  }

  const count = Object.keys(errors).length

  return (
    <AppScreen>
      <AppBar back="/driver" title={t.register.title} />
      <form className="screen" onSubmit={submit} noValidate>
        <div className="screen__body form">
          <p className="t-lead muted">{t.register.lead}</p>
          {submitted && count > 0 && (
            <div ref={summaryRef} tabIndex={-1} className="note note--error" role="alert">
              <Icon name="alert" size={16} />{fmt(t.register.errSummary, { n: count })}
            </div>
          )}

          <fieldset className="form__group">
            <legend className="form__legend">{t.register.you}</legend>
            <TextField label={t.register.name} hint={t.register.nameHint} autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
            <TextField label={t.register.phone} hint={t.register.phoneHint} type="tel" inputMode="tel" autoComplete="tel" placeholder="0911 234 567" value={f.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} />
          </fieldset>

          <fieldset className="form__group">
            <legend className="form__legend">{t.register.vehicle}</legend>
            <Segmented
              legend={t.register.type}
              name="vehicle"
              value={f.vehicle}
              onChange={(v) => set('vehicle', v)}
              options={[{ value: 'minibus', label: t.common.minibus, icon: 'minibus' }, { value: 'bajaj', label: t.common.bajaj, icon: 'bajaj' }]}
            />
            <TextField label={t.register.plate} hint={t.register.plateHint} placeholder="3-A 01422" autoCapitalize="characters" value={f.plate} onChange={(e) => set('plate', e.target.value)} error={errors.plate} />
            <TextField label={t.register.route} placeholder={t.register.routePlaceholder} value={f.route} onChange={(e) => set('route', e.target.value)} />
          </fieldset>

          <fieldset className="form__group">
            <legend className="form__legend">{t.register.payments}</legend>
            <TextField label={t.register.wallet} hint={t.register.walletHint} placeholder="$wallet.example/your-name" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="url" value={f.wallet} onChange={(e) => set('wallet', e.target.value)} error={errors.wallet} />
            <Checkbox label={t.register.agree} checked={f.agree} onChange={(v) => set('agree', v)} error={errors.agree} />
          </fieldset>
        </div>
        <ActionBar>
          <Button type="submit" block arrow>{t.register.submit}</Button>
        </ActionBar>
      </form>
    </AppScreen>
  )
}
