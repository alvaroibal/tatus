import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import 'fake-indexeddb/auto'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { button, click, render, settle, stubLocalStorage, type, waitUntil, type Screen } from '../../../test/dom'
import { db } from '../../../db/db'
import { MemoryServer, MemoryTransport } from '../../../sync/memoryTransport'
import { setTransport, stopSync } from '../../../sync/runner'
import { getSyncState, clearSyncState } from '../../../sync/keyStore'
import SyncSetup from '../SyncSetup'

stubLocalStorage()
let server: MemoryServer

beforeEach(async () => {
  server = new MemoryServer()
  setTransport(new MemoryTransport(server))
  await clearSyncState()
})
afterEach(() => stopSync())

const app = () => render(
  <MemoryRouter initialEntries={['/ajustes/sync/activar']}>
    <Routes>
      <Route path="/ajustes/sync/activar" element={<SyncSetup />} />
      <Route path="/ajustes/sync" element={<p>estado de la sync</p>} />
    </Routes>
  </MemoryRouter>,
)

const shownWords = (s: Screen) => [...s.container.querySelectorAll('ol li .font-letter')].map(el => el.textContent ?? '')

/** Pulsa "Ya la he apuntado" y contesta las dos palabras pedidas (bien o mal). */
async function confirm(s: Screen, words: string[], correct: boolean) {
  await click(button(s.container, 'Ya la he apuntado'))
  const inputs = [...s.container.querySelectorAll<HTMLInputElement>('input')]
  expect(inputs).toHaveLength(2)
  for (const input of inputs) {
    const pos = Number(input.id.replace('word-', ''))
    // En mayúsculas y sin acentos también vale.
    const answer = correct ? words[pos].toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '') : 'zzzz'
    await type(input, answer)
  }
  await click(button(s.container, 'Comprobar y activar'))
}

describe('SyncSetup', () => {
  it('enseña 12 palabras y con las dos palabras correctas activa la sync', async () => {
    await db.profiles.add({ name: 'Marco', birthDate: new Date('2026-09-01'), createdAt: new Date() })
    const s = await app()
    const words = shownWords(s)
    expect(words).toHaveLength(12)
    expect(words.every(w => w.length > 0)).toBe(true)
    expect(server.spaces.size).toBe(0) // nada en el servidor antes de confirmar

    await confirm(s, words, true)
    await waitUntil(() => s.text().includes('La copia de seguridad sigue en Ajustes por si la necesitas.'))
    expect(s.text()).toContain('Se ha subido 1 recuerdo.')
    const state = await getSyncState()
    expect(state?.enabled).toBe(true)
    expect(server.spaces.has(state!.spaceId)).toBe(true)
    s.unmount()
  })

  it('con palabras incorrectas no activa y vuelve a enseñar la frase', async () => {
    const s = await app()
    const words = shownWords(s)
    await confirm(s, words, false)
    await settle()
    expect(await getSyncState()).toBeUndefined()
    expect(server.spaces.size).toBe(0)
    expect(s.text()).toContain('Esas palabras no coinciden')
    expect(shownWords(s)).toEqual(words) // la misma frase
    s.unmount()
  })
})
