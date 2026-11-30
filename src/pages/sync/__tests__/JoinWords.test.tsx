import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import Dexie from 'dexie'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { button, click, render, stubLocalStorage, type, waitUntil } from '../../../test/dom'
import { MemoryServer, MemoryTransport } from '../../../sync/memoryTransport'

// Dos móviles con un servidor en memoria (patrón de runner.test.ts): cada uno
// es una copia nueva de los módulos con su propio IndexedDB. A activa por código;
// B recorre la pantalla de verdad (SyncLink) escribiendo la frase de A.

const store = stubLocalStorage()
let server: MemoryServer
const stops: (() => void)[] = []

async function device(id: string) {
  vi.resetModules()
  Dexie.dependencies.indexedDB = new IDBFactory()
  Dexie.dependencies.IDBKeyRange = IDBKeyRange
  localStorage.setItem('tatus-device-id', id)
  const { db } = await import('../../../db/db')
  const runner = await import('../../../sync/runner')
  const { getSyncState } = await import('../../../sync/keyStore')
  const crypto = await import('../../../sync/crypto')
  runner.setTransport(new MemoryTransport(server))
  stops.push(runner.stopSync)
  return { db, runner, getSyncState, crypto }
}

/** Monta SyncLink (unirse) en el móvil que se acaba de crear con device(). */
async function joinScreen() {
  const { default: SyncLink } = await import('../SyncLink')
  const { OverlayHost } = await import('../../../components/OverlayHost')
  return render(
    <MemoryRouter initialEntries={['/ajustes/sync/vincular']}>
      <Routes>
        <Route path="/ajustes/sync/vincular" element={<SyncLink />} />
        <Route path="/" element={<p>pantalla de inicio</p>} />
      </Routes>
      <OverlayHost />
    </MemoryRouter>,
  )
}

async function deviceA() {
  const a = await device('A')
  await a.runner.enableSync()
  await a.db.profiles.add({ name: 'Marco', birthDate: new Date('2026-09-01'), createdAt: new Date() })
  await a.db.diaryEntries.add({ profileId: 1, date: new Date('2026-10-01'), week: 4, text: 'primer paseo', milestone: false })
  await a.runner.syncNow()
  return a.crypto.seedToPhrase((await a.getSyncState())!.seed)
}

beforeEach(() => {
  store.clear()
  server = new MemoryServer()
})
afterEach(() => { for (const stop of stops.splice(0)) stop() })

async function typePhrase(container: HTMLElement, phrase: string) {
  await click(button(container, 'Escribir las 12 palabras'))
  await type(container.querySelector<HTMLInputElement>('input[aria-label="Palabra 1"]')!, phrase)
  await click(button(container, /^Unirme$/))
}

describe('Unirse escribiendo la frase', () => {
  it('B con la frase de A recibe los datos y abre el perfil recibido', async () => {
    const phrase = await deviceA()
    const b = await device('B')
    const s = await joinScreen()
    await typePhrase(s.container, phrase)
    await waitUntil(() => s.text().includes('pantalla de inicio'))

    const profiles = await b.db.profiles.toArray()
    expect(profiles.map(p => p.name)).toEqual(['Marco'])
    expect(await b.db.diaryEntries.count()).toBe(1)
    expect((await b.db.appConfig.get(1))?.activeProfileId).toBe(profiles[0].id)
    expect((await b.getSyncState())?.enabled).toBe(true)
    s.unmount()
  })

  it('si B ya tenía perfiles, avisa de que se combinarán antes de unirse', async () => {
    const phrase = await deviceA()
    const b = await device('B')
    const own = Number(await b.db.profiles.add({ name: 'Bebé de B', birthDate: new Date('2026-08-01'), createdAt: new Date() }))
    await b.db.appConfig.put({ id: 1, activeProfileId: own, role: 'mama' })
    const s = await joinScreen()
    await typePhrase(s.container, phrase)

    await waitUntil(() => s.text().includes('Los datos de este móvil se combinarán con los de tu pareja'))
    // Cancelar: no se une
    await click(button(s.container, 'Cancelar'))
    expect(await b.getSyncState()).toBeUndefined()

    // Aceptar: se une y abre el perfil recibido (no el suyo)
    await click(button(s.container, /^Unirme$/))
    await waitUntil(() => s.text().includes('Los datos de este móvil se combinarán'))
    await click(button(s.container, /^Unir$/))
    await waitUntil(() => s.text().includes('pantalla de inicio'))
    const names = (await b.db.profiles.toArray()).map(p => p.name).sort()
    expect(names).toEqual(['Bebé de B', 'Marco'])
    const config = await b.db.appConfig.get(1)
    expect((await b.db.profiles.get(config!.activeProfileId))?.name).toBe('Marco')
    expect(config?.role).toBe('mama') // el resto de appConfig no se toca
    s.unmount()
  })
})
