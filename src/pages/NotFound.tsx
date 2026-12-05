import { useT } from '../i18n'
import { AppBar, AppScreen } from '../components/chrome'
import { Button } from '../components/ui'

export function NotFound() {
  const t = useT()
  return (
    <AppScreen>
      <AppBar />
      <div className="screen">
        <div className="screen__body empty">
          <p className="display t-d2">404</p>
          <p className="muted">{t.scan.notFound}</p>
          <Button to="/" variant="secondary">{t.common.back}</Button>
        </div>
      </div>
    </AppScreen>
  )
}
