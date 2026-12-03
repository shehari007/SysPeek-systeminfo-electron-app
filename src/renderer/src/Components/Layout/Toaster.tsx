import { dismissToast, useToasts } from '../../lib/toast'
import { Icon } from '../ui/icons'

const ICONS = { good: 'check', bad: 'alert', info: 'info' } as const

export default function Toaster(): React.JSX.Element {
  const toasts = useToasts()
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div className="toast" key={t.id} data-tone={t.tone} onClick={() => dismissToast(t.id)}>
          <Icon name={ICONS[t.tone]} className="toast-icon" size={15} />
          <div style={{ minWidth: 0 }}>
            <div>{t.title}</div>
            {t.description ? <div className="toast-desc">{t.description}</div> : null}
          </div>
        </div>
      ))}
    </div>
  )
}
