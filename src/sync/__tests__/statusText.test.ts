import { describe, it, expect } from 'vitest'
import { pendingText, syncStatusText, timeAgo } from '../statusText'
import { SYNC_MESSAGES } from '../messages'

const NOW = new Date('2026-11-30T12:00:00').getTime()

describe('textos del estado de la sincronización', () => {
  it('timeAgo', () => {
    expect(timeAgo(NOW - 10_000, NOW)).toBe('hace un momento')
    expect(timeAgo(NOW - 2 * 60_000, NOW)).toBe('hace 2 min')
    expect(timeAgo(NOW - 3 * 3_600_000, NOW)).toBe('hace 3 h')
    expect(timeAgo(new Date('2026-10-12T12:00:00').getTime(), NOW)).toBe('el 12 de octubre')
  })

  it('Al día / Sincronizando / Sin conexión / Error / Desactivada', () => {
    const base = { pending: 0 }
    expect(syncStatusText({ ...base, state: 'idle', lastSyncAt: NOW - 120_000 }, NOW).label).toBe('Al día · hace 2 min')
    expect(syncStatusText({ ...base, state: 'syncing' }, NOW).label).toBe('Sincronizando…')
    expect(syncStatusText({ ...base, state: 'error', lastError: SYNC_MESSAGES.network }, NOW).label).toBe('Sin conexión')
    expect(syncStatusText({ ...base, state: 'error', lastError: SYNC_MESSAGES.generic }, NOW).label).toBe('Error')
    expect(syncStatusText({ ...base, state: 'off' }, NOW).label).toBe('Desactivada')
  })

  it('pendientes', () => {
    expect(pendingText(0)).toBe('')
    expect(pendingText(1)).toBe('1 cambio pendiente')
    expect(pendingText(1240)).toMatch(/^1.?240 cambios pendientes$/)
  })
})
