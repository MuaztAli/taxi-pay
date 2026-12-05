import { useT } from '../../i18n'
import { payLink } from '../../lib/qr'
import { Redirect } from '../../lib/router'
import { currentDriver, useAppState } from '../../lib/store'
import { ActionBar, AppBar, AppScreen } from '../../components/chrome'
import { Sticker } from '../../components/Sticker'
import { Button } from '../../components/ui'

export function StickerPage() {
  const t = useT()
  const driver = currentDriver(useAppState())
  if (!driver) return <Redirect to="/driver" />
  const link = payLink(driver, `${window.location.origin}${window.location.pathname.replace(/\/$/, '')}`)
  return (
    <AppScreen className="sticker-page">
      <AppBar back="/driver" title={t.sticker.title} />
      <div className="screen">
        <div className="screen__body">
          <p className="muted no-print">{t.sticker.lead}</p>
          <div className="sticker-stage">
            <Sticker driver={driver} link={link} />
          </div>
        </div>
        <ActionBar>
          <Button block icon="print" onClick={() => window.print()}>{t.sticker.print}</Button>
        </ActionBar>
      </div>
    </AppScreen>
  )
}
