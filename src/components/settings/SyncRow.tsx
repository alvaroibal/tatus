import { useNavigate } from 'react-router-dom'
import { isSyncAvailable } from '../../sync/available'
import { useSyncStatus } from '../../sync/useSyncStatus'
import { pendingText, syncStatusText } from '../../sync/statusText'
import { LinkRow } from '../ui'

/** Entrada a "Sincronizar entre móviles". Solo existe si el build tiene servidor. */
export function SyncRow() {
  if (!isSyncAvailable()) return null
  return <SyncRowInner />
}

function SyncRowInner() {
  const navigate = useNavigate()
  const status = useSyncStatus()
  const { label } = syncStatusText(status)
  const pending = status.state === 'off' ? '' : pendingText(status.pending)
  return (
    <section className="px-5 mb-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">Sincronización</p>
      <LinkRow
        icon="repeat"
        title="Sincronizar entre móviles"
        subtitle={pending ? `${label} · ${pending}` : label}
        onClick={() => navigate('/ajustes/sync')}
      />
    </section>
  )
}
