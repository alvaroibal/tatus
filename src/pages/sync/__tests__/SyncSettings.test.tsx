import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import 'fake-indexeddb/auto'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { button, click, render, stubLocalStorage, waitUntil } from '../../../test/dom'
import { MemoryServer, MemoryTransport } from '../../../sync/memoryTransport'
import { db } from '../../../db/db'
import { enableSync, setTransport, stopSync } from '../../../sync/runner'
import { clearSyncState, getSyncState } from '../../../sync/keyStore'
import { seedToPhrase } from '../../../sync/crypto'
import { OverlayHost } from '../../../components/OverlayHost'
import SyncSettings from '../SyncSettings'

stubLocalStorage()
let server: MemoryServer

beforeEach(async () => {
  server = new MemoryServer()
  setTransport(new MemoryTransport(server))
  await clearSyncState()
})
afterEach(() => stopSync())

const app = () => render(
  <MemoryRouter initialEntries={['/ajustes/sync']}>
    <Routes>
      <Route path="/ajustes/sync" element={<SyncSettings />} />
      <Route path="/ajustes/sync/activar" element={<p>pantalla de activar</p>} />
      <Route path="/ajustes/sync/vincular" element={<p>pantalla de vincular</p>} />
    </Routes>
    <OverlayHost />
  </MemoryRouter>,
)

describe('SyncSettings', () => {
  it('desactivada: activar o unirse con el código de tu pareja', async () => {
    const s = await app()
    expect(s.text()).toContain('Activar sincronización')
    expect(s.text()).toContain('Unirme con su código')
    await click(button(s.container, 'Activar sincronización'))
    expect(s.text()).toContain('pantalla de activar')
    s.unmount()
  })

  it('activada: estado "Al día", sincronizar ahora y frase solo tras confirmar', async () => {
    await enableSync()
    const s = await app()
    await waitUntil(() => s.text().includes('Al día'))
    await click(button(s.container, 'Sincronizar ahora'))
    await waitUntil(() => s.text().includes('Al día · hace un momento'))

    const words = seedToPhrase((await getSyncState())!.seed).split(' ')
    await click(button(s.container, 'Ver frase de rescate'))
    expect(s.text()).toContain('¿Ver la frase de rescate?')
    await click(button(s.container, 'Cancelar'))
    expect(s.text()).not.toContain(words[0] + words[1])
    expect(s.container.querySelector('ol')).toBeNull()

    await click(button(s.container, 'Ver frase de rescate'))
    await click(button(s.container, 'Ver la frase'))
    const shown = [...s.container.querySelectorAll('ol li .font-letter')].map(e => e.textContent)
    expect(shown).toEqual(words)

    await click(button(s.container, 'Añadir el móvil de tu pareja'))
    expect(s.text()).toContain('pantalla de vincular')
    s.unmount()
  })

  it('"Borrar mis datos del servidor": tras confirmar, el servidor no tiene la familia y syncState queda vacío; lo local sigue', async () => {
    await db.profiles.add({ name: 'Marco', birthDate: new Date('2026-09-01'), createdAt: new Date() })
    await enableSync()
    const spaceId = (await getSyncState())!.spaceId
    expect(server.countRecords(spaceId)).toBeGreaterThan(0)
    const s = await app()
    await click(button(s.container, 'Qué se guarda y dónde'))
    expect(s.text()).toContain('Unión Europea')
    expect(s.text()).toContain('Sin cuenta. Sin anuncios. Tus datos viven en tu móvil.')

    await click(button(s.container, 'Borrar mis datos del servidor'))
    await click(button(s.container, 'Cancelar'))
    expect(server.spaces.has(spaceId)).toBe(true)

    await click(button(s.container, 'Borrar mis datos del servidor'))
    await click(button(s.container, 'Borrar del servidor'))
    await waitUntil(() => s.text().includes('Activar sincronización'))
    expect(server.spaces.has(spaceId)).toBe(false)
    expect(server.countRecords(spaceId)).toBe(0)
    expect(await getSyncState()).toBeUndefined()
    expect(await db.profiles.count()).toBe(1)
    s.unmount()
  })
})
