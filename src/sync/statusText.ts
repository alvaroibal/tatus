import { SYNC_MESSAGES } from './messages'
import type { SyncStatus } from './useSyncStatus'

// Textos del estado de la sincronización (Ajustes y "Sincronizar entre móviles").

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** "hace un momento", "hace 5 min", "hace 3 h", "el 12 de octubre". */
export function timeAgo(at: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - at)
  if (diff < MINUTE) return 'hace un momento'
  if (diff < HOUR) return `hace ${Math.floor(diff / MINUTE)} min`
  if (diff < DAY) return `hace ${Math.floor(diff / HOUR)} h`
  return `el ${new Date(at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`
}

export type SyncTone = 'ok' | 'busy' | 'offline' | 'error' | 'off'

export interface SyncStatusText {
  label: string
  tone: SyncTone
}

/** Al día · hace X / Sincronizando / Sin conexión / Error / Desactivada. */
export function syncStatusText(status: SyncStatus, now: number = Date.now()): SyncStatusText {
  switch (status.state) {
    case 'syncing':
      return { label: 'Sincronizando…', tone: 'busy' }
    case 'error':
      return status.lastError === SYNC_MESSAGES.network
        ? { label: 'Sin conexión', tone: 'offline' }
        : { label: 'Error', tone: 'error' }
    case 'idle':
      return { label: status.lastSyncAt ? `Al día · ${timeAgo(status.lastSyncAt, now)}` : 'Al día', tone: 'ok' }
    default:
      return { label: 'Desactivada', tone: 'off' }
  }
}

/** "1 cambio pendiente" / "3 cambios pendientes"; vacío si no hay. */
export function pendingText(pending: number): string {
  if (pending <= 0) return ''
  return pending === 1 ? '1 cambio pendiente' : `${pending.toLocaleString('es-ES')} cambios pendientes`
}

/** "1 recuerdo" / "1.240 recuerdos". */
export function memories(n: number): string {
  return n === 1 ? '1 recuerdo' : `${n.toLocaleString('es-ES')} recuerdos`
}
