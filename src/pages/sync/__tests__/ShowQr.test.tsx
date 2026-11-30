import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act } from 'react'
import 'fake-indexeddb/auto'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, stubLocalStorage, waitUntil } from '../../../test/dom'
import { MemoryServer, MemoryTransport } from '../../../sync/memoryTransport'
import { enableSync, setTransport, stopSync } from '../../../sync/runner'
import { clearSyncState } from '../../../sync/keyStore'
import { QR_LIFETIME_MS } from '../../../components/sync/ShowQr'
import SyncLink from '../SyncLink'

stubLocalStorage()

beforeEach(async () => {
  setTransport(new MemoryTransport(new MemoryServer()))
  await clearSyncState()
})
afterEach(() => stopSync())

const app = () => render(
  <MemoryRouter initialEntries={['/ajustes/sync/vincular?modo=mostrar']}>
    <Routes>
      <Route path="/ajustes/sync/vincular" element={<SyncLink />} />
      <Route path="/ajustes/sync" element={<p>estado de la sync</p>} />
    </Routes>
  </MemoryRouter>,
)

describe('SyncLink ?modo=mostrar (QR)', () => {
  it('sin la sync activada vuelve al estado', async () => {
    const s = await app()
    expect(s.text()).toContain('estado de la sync')
    s.unmount()
  })

  it('pinta el QR con el aviso y se cierra solo a los 2 minutos', async () => {
    await enableSync()
    // Sin relojes falsos (Dexie y fake-indexeddb también usan setTimeout): se
    // captura el temporizador de 2 min que programa la pantalla y se dispara.
    const timers = vi.spyOn(globalThis, 'setTimeout')
    const s = await app()
    await waitUntil(() => !!s.container.querySelector('svg path'))
    expect(s.text()).toContain('Enséñalo solo a tu pareja, en persona.')
    expect(s.container.querySelector('svg path')!.getAttribute('d')).toMatch(/^M\d+ \d+h1v1h-1z/)

    const close = timers.mock.calls.find(([, ms]) => ms === QR_LIFETIME_MS)?.[0]
    timers.mockRestore()
    expect(QR_LIFETIME_MS).toBe(120_000)
    expect(typeof close).toBe('function')
    await act(async () => { (close as () => void)() })
    await waitUntil(() => s.text().includes('estado de la sync'))
    s.unmount()
  })

  it('se cierra si la app pasa a segundo plano', async () => {
    await enableSync()
    const s = await app()
    await waitUntil(() => !!s.container.querySelector('svg path'))
    const vis = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    vis.mockRestore()
    await waitUntil(() => s.text().includes('estado de la sync'))
    s.unmount()
  })
})
