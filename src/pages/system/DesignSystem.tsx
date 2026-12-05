import { useState } from 'react'
import { EXAMPLE_DRIVERS } from '../../lib/domain'
import { payLink } from '../../lib/qr'
import { Link } from '../../lib/router'
import { LangSwitch, Sheet, toast } from '../../components/chrome'
import { Logo, Mark } from '../../components/Brand'
import { Icon, ICON_NAMES } from '../../components/Icon'
import { Sticker } from '../../components/Sticker'
import { Avatar, Button, Checkbox, ExampleTag, Plate, Segmented, SimulatedTag, StatusBadge, TextField } from '../../components/ui'
import { Breakdown, DriverCard } from '../pay/views'

/**
 * Living reference for the TaxiPay design system. Every swatch and component
 * below is the real token or component the product uses, not a picture of it.
 */
const COLORS: { group: string; items: [string, string, string][] }[] = [
  { group: 'Brand', items: [['--ink', '#0A1A33', 'Text, primary actions'], ['--night', '#071A3D', 'Dark sections'], ['--blue', '#2C6CC0', 'Accent, links, focus'], ['--blue-soft', '#9EC3FF', 'Accent on night'], ['--livery', '#4C8DFF', 'Mark and sticker only']] },
  { group: 'Neutrals', items: [['--ivory', '#F4F1EB', 'Page'], ['--paper', '#FFFFFF', 'Cards, sheets'], ['--panel', '#E9EDF3', 'Product panel, tracks'], ['--rule', '#DCD6CB', 'Hairlines on ivory'], ['--muted', '#5A6372', 'Secondary text']] },
  { group: 'Payment states', items: [['--success', '#17724A', 'Paid / received'], ['--pending', '#8A5A00', 'Pending'], ['--failed', '#B3261E', 'Failed'], ['--cancelled', '#5A6372', 'Cancelled'], ['--simulated', '#4A3AA8', 'Simulated, always']] },
]

const TYPE = [
  ['Hero', 'display t-hero', 'Pay the fare.', 'Instrument Serif 400 · 54→136px · leading 0.94 · tracking −2%'],
  ['Display 1', 'display t-d1', 'One sticker. Every wallet.', 'Instrument Serif · 42→80px'],
  ['Display 2', 'display t-d2', 'A fifteen-birr ride', 'Instrument Serif · 34→58px'],
  ['Title', 't-title', 'Review payment', 'Inter 600 · 22px'],
  ['Lead', 't-lead', 'Scan the code in any minibus or bajaj.', 'Inter 400 · 18px / 1.6'],
  ['Body', '', 'Passengers see your name and plate before they pay.', 'Inter 400 · 16px / 1.55'],
  ['Small', 't-small', 'Quote from Wallet A · valid for 4:59', 'Inter 400 · 14px'],
  ['Caption', 't-caption', 'Photo: Rod Waddington, CC BY-SA 2.0', 'Inter 400 · 12px'],
] as const

const SPACE = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160]

export function DesignSystem() {
  const [sheet, setSheet] = useState(false)
  const [seg, setSeg] = useState<'minibus' | 'bajaj'>('minibus')
  const [agree, setAgree] = useState(false)
  const driver = EXAMPLE_DRIVERS[0]
  return (
    <div className="ds">
      <header className="ds__bar">
        <Link to="/" aria-label="TaxiPay home"><Logo size={28} showPlace /></Link>
        <span className="ds__title">Design system</span>
        <LangSwitch />
      </header>
      <main id="main" className="ds__main">
        <section className="ds__intro">
          <h1 className="display t-d1">The TaxiPay system</h1>
          <p className="t-lead muted">Tokens and components shared by the website, the passenger app and the driver app. Cinematic and editorial on the website, quiet and legible in the app. One accent, real photography, no decoration without a job.</p>
        </section>

        <DsSection title="Brand" id="brand">
          <div className="ds-brand">
            <div className="ds-tile ds-tile--ivory"><Logo size={44} showPlace /></div>
            <div className="ds-tile ds-tile--night"><Logo size={44} tone="light" showPlace /></div>
            <div className="ds-tile ds-tile--ivory ds-marks">
              {[64, 40, 24, 16].map((s) => <Mark key={s} size={s} />)}
            </div>
          </div>
          <p className="ds-note">The mark is the minibus livery as a coin: a white upper half and a blue lower half, separated by the dark band that runs along Ethiopia’s blue-and-white taxis. It holds up at 16px. The wordmark is Inter at 640 weight with −3.5% tracking. “Jimma” is an optional serif locator. Minimum clear space around the mark is half its height.</p>
        </DsSection>

        <DsSection title="Colour" id="colour">
          {COLORS.map((g) => (
            <div key={g.group} className="ds-colors">
              <h3 className="ds-sub">{g.group}</h3>
              <ul>
                {g.items.map(([v, hex, use]) => (
                  <li key={v}>
                    <span className="ds-swatch" style={{ background: `var(${v})` }} />
                    <code>{v}</code><span className="mono muted">{hex}</span><span className="t-small muted">{use}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="ds-note">Text pairs meet WCAG AA: ink on ivory 15.4:1, muted on ivory 5.4:1, blue on ivory 4.6:1, every state colour on its wash at least 5.1:1. State is never shown by colour alone. Each badge carries an icon and a word.</p>
        </DsSection>

        <DsSection title="Typography" id="type">
          <ul className="ds-type">
            {TYPE.map(([name, cls, sample, spec]) => (
              <li key={name}>
                <span className="ds-type__name">{name}</span>
                <span className={cls}>{sample}</span>
                <span className="t-caption muted">{spec}</span>
              </li>
            ))}
          </ul>
          <div className="ds-scripts">
            <div lang="am"><p className="display t-d2">ታሪፉን ይክፈሉ፣ ያለ ዝርዝር ገንዘብ።</p><p className="t-caption muted">Amharic: Noto Serif Ethiopic for display, Noto Sans Ethiopic for text. Leading 1.18, no negative tracking, no italic (emphasis uses colour).</p></div>
            <div lang="om"><p className="display t-d2">Taarifa kaffali, <em>jijjiirraa malee.</em></p><p className="t-caption muted">Afaan Oromoo: Latin script, display sizes step down about 12% for long compounds.</p></div>
          </div>
        </DsSection>

        <DsSection title="Space, radius, breakpoints" id="space">
          <div className="ds-space">
            {SPACE.map((s) => <div key={s}><span style={{ width: s, height: s }} /><code>{s}</code></div>)}
          </div>
          <dl className="facts ds-facts">
            <div><dt>Radius</dt><dd>6 · 10 · 16 · 24 · 32 · pill</dd></div>
            <div><dt>Breakpoints</dt><dd>480 · 768 · 1024 · 1280 (mobile first)</dd></div>
            <div><dt>Content width</dt><dd>1200px, gutter 20→40px; app column 480px</dd></div>
            <div><dt>Touch targets</dt><dd>52px primary, 44px minimum</dd></div>
            <div><dt>Motion</dt><dd>120 / 220 / 420ms, ease cubic-bezier(.2,.7,.2,1); off under reduced motion</dd></div>
          </dl>
        </DsSection>

        <DsSection title="Buttons" id="buttons">
          <div className="ds-row">
            <Button arrow>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button size="m" icon="qr">With icon</Button>
            <Button disabled>Disabled</Button>
            <Button loading>Loading</Button>
          </div>
          <div className="ds-row ds-row--night on-dark">
            <Button variant="light" arrow>Light on dark</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
        </DsSection>

        <DsSection title="Payment states" id="states">
          <div className="ds-row">
            <StatusBadge status="pending" />
            <StatusBadge status="completed" />
            <StatusBadge status="completed" receivedLabel />
            <StatusBadge status="failed" />
            <StatusBadge status="cancelled" />
            <SimulatedTag />
            <SimulatedTag size="m" />
            <ExampleTag />
          </div>
          <p className="ds-note">“Simulated” is its own dashed tag, not a state. It sits beside every state, every receipt and every amount a person could mistake for real money. Example data carries a separate grey “Example” tag.</p>
        </DsSection>

        <DsSection title="Forms" id="forms">
          <div className="ds-form">
            <TextField label="Plate number" hint="Exactly as on the plate." placeholder="3-A 01422" />
            <TextField label="Wallet address" defaultValue="wallet.example" error="Enter a wallet address starting with $ or https://." />
            <Segmented legend="Vehicle type" name="ds-seg" value={seg} onChange={setSeg} options={[{ value: 'minibus', label: 'Minibus', icon: 'minibus' }, { value: 'bajaj', label: 'Bajaj', icon: 'bajaj' }]} />
            <Checkbox label="I understand payments are simulated." checked={agree} onChange={setAgree} />
          </div>
        </DsSection>

        <DsSection title="Cards and data" id="cards">
          <div className="ds-cards">
            <DriverCard driver={driver} />
            <div className="ds-card"><Breakdown receiveMinor={1500} feeMinor={15} debitMinor={1515} /></div>
            <div className="ds-card ds-row"><Avatar text="AK" /><Avatar text="CG" tone="blue" /><Plate plate="3-A 01422" size="s" /><Plate plate="3-A 01422" /></div>
          </div>
        </DsSection>

        <DsSection title="Overlays and feedback" id="overlays">
          <div className="ds-row">
            <Button variant="secondary" onClick={() => setSheet(true)}>Open bottom sheet</Button>
            <Button variant="secondary" onClick={() => toast('Payment received · ETB 15.00 · Simulated', 'success')}>Show toast</Button>
          </div>
          <Sheet open={sheet} onClose={() => setSheet(false)} title="Bottom sheet">
            <p className="muted">Native dialog: focus is trapped, Esc closes, the page behind is inert. Used for menus and confirmations, never for primary flows.</p>
            <div style={{ marginTop: 16 }}><Button block onClick={() => setSheet(false)}>Got it</Button></div>
          </Sheet>
        </DsSection>

        <DsSection title="Icons" id="icons">
          <ul className="ds-icons">
            {ICON_NAMES.map((n) => <li key={n}><Icon name={n} size={22} /><code>{n}</code></li>)}
          </ul>
          <p className="ds-note">24px grid, 1.75px stroke, round caps. Icons support a word and never replace one, except universal controls (back, close, menu) which carry an aria-label.</p>
        </DsSection>

        <DsSection title="Window sticker" id="sticker">
          <div className="ds-sticker"><Sticker driver={driver} link={payLink(driver, window.location.origin)} /></div>
          <p className="ds-note">100 × 150 mm vinyl, always trilingual. QR at error-correction level M with a 4-module quiet zone. The taxi code and plate print large beside it so a passenger can type the code or compare the plate. Rounded finder patterns give it the TaxiPay look without hurting scan rates.</p>
        </DsSection>
      </main>
    </div>
  )
}

function DsSection({ title, id, children }: { title: string; id: string; children: React.ReactNode }) {
  return (
    <section className="ds-section" id={id} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="ds-section__title">{title}</h2>
      <div className="ds-section__body">{children}</div>
    </section>
  )
}
