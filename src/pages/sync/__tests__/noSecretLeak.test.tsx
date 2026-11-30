import { describe, it, expect, vi, afterEach } from 'vitest'
import Dexie from 'dexie'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { button, click, render, stubLocalStorage, type, waitUntil, type Screen } from '../../../test/dom'
import { MemoryServer, MemoryTransport } from '../../../sync/memoryTransport'

// Recorre los flujos de verdad (activar con frase y confirmación, ver la frase,
// QR, unirse por palabras en otro móvil) y comprueba que el secreto no acaba en
// localStorage, sessionStorage, la URL ni el historial.

const local = stubLocalStorage()
const server = new MemoryServer()
const visited: string[] = []
const stops: (() => void)[] = []
afterEach(() => { for (const stop of stops.splice(0)) stop() })

function Probe() {
  const loc = useLocation()
  visited.push(loc.pathname + loc.search + loc.hash)
  return null
}

async function device(id: string, path: string) {
  vi.resetModules()
  Dexie.dependencies.indexedDB = new IDBFactory()
  Dexie.dependencies.IDBKeyRange = IDBKeyRange
  localStorage.setItem('tatus-device-id', id)
  const { db } = await import('../../../db/db')
  const runner = await import('../../../sync/runner')
  runner.setTransport(new MemoryTransport(server))
  stops.push(runner.stopSync)
  const { getSyncState } = await import('../../../sync/keyStore')
  const crypto = await import('../../../sync/crypto')
  const { OverlayHost } = await import('../../../components/OverlayHost')
  const [SyncSettings, SyncSetup, SyncLink] = await Promise.all([
    import('../SyncSettings'), import('../SyncSetup'), import('../SyncLink'),
  ]).then(ms => ms.map(m => m.default))
  const screen = await render(
    <MemoryRouter initialEntries={[path]}>
      <Probe />
      <Routes>
        <Route path="/" element={<p>inicio</p>} />
        <Route path="/ajustes/sync" element={<SyncSettings />} />
        <Route path="/ajustes/sync/activar" element={<SyncSetup />} />
        <Route path="/ajustes/sync/vincular" element={<SyncLink />} />
      </Routes>
      <OverlayHost />
    </MemoryRouter>,
  )
  return { db, getSyncState, crypto, screen }
}

const words = (s: Screen) => [...s.container.querySelectorAll('ol li .font-letter')].map(e => e.textContent ?? '')

describe('el secreto no sale de IndexedDB', () => {
  it('ni la frase ni la seed aparecen en localStorage, sessionStorage ni en la URL', async () => {
    // Móvil A: activar con la frase y la confirmación
    const a = await device('A', '/ajustes/sync/activar')
    await a.db.profiles.add({ name: 'Marco', birthDate: new Date('2026-09-01'), createdAt: new Date() })
    const shown = words(a.screen)
    await click(button(a.screen.container, 'Ya la he apuntado'))
    for (const input of a.screen.container.querySelectorAll<HTMLInputElement>('input')) {
      await type(input, shown[Number(input.id.replace('word-', ''))])
    }
    await click(button(a.screen.container, 'Comprobar y activar'))
    await waitUntil(() => a.screen.text().includes('Listo'))
    await click(button(a.screen.container, 'Listo'))
    // Ver la frase y enseñar el QR
    await click(button(a.screen.container, 'Ver frase de rescate'))
    await click(button(a.screen.container, 'Ver la frase'))
    await click(button(a.screen.container, 'Añadir el móvil de tu pareja'))
    await waitUntil(() => !!a.screen.container.querySelector('svg path'))
    const seed = (await a.getSyncState())!.seed
    const phrase = a.crypto.seedToPhrase(seed)
    const secrets = [
      phrase,
      phrase.split(' ').slice(0, 3).join(' '),
      a.crypto.encodeQr(seed),
      a.crypto.encodeQr(seed).slice('tatus-sync:1:'.length),
      Array.from(seed, x => x.toString(16).padStart(2, '0')).join(''),
    ]
    expect(shown.join(' ')).toBe(phrase)
    a.screen.unmount()

    // Móvil B: unirse escribiendo la frase
    const b = await device('B', '/ajustes/sync/vincular')
    await click(button(b.screen.container, 'Escribir las 12 palabras'))
    await type(b.screen.container.querySelector<HTMLInputElement>('input[aria-label="Palabra 1"]')!, phrase)
    await click(button(b.screen.container, /^Unirme$/))
    await waitUntil(() => b.screen.text().includes('inicio'))
    expect(await b.db.profiles.count()).toBe(1)
    b.screen.unmount()

    const session = Object.keys(sessionStorage).map(k => `${k}=${sessionStorage.getItem(k)}`)
    const dump = [...local.entries()].map(([k, v]) => `${k}=${v}`).concat(session, visited, window.location.href, String(history.state)).join('\n')
    expect(visited).toContain('/ajustes/sync/vincular?modo=mostrar')
    for (const secret of secrets) expect(dump).not.toContain(secret)
  })
})
