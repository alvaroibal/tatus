import { describe, it, expect, vi, afterEach, beforeAll } from 'vitest'
import 'fake-indexeddb/auto'
import { MemoryRouter } from 'react-router-dom'
import { render, stubLocalStorage } from '../../test/dom'
import { db } from '../../db/db'
import Settings from '../Settings'

stubLocalStorage()

beforeAll(async () => {
  const id = Number(await db.profiles.add({ name: 'Marco', birthDate: new Date('2026-09-01'), createdAt: new Date() }))
  await db.appConfig.put({ id: 1, activeProfileId: id })
})

afterEach(() => vi.unstubAllEnvs())

const renderSettings = () => render(<MemoryRouter><Settings /></MemoryRouter>)

describe('Ajustes → fila "Sincronizar entre móviles"', () => {
  it('no aparece si el build no tiene servidor', async () => {
    const s = await renderSettings()
    expect(s.text()).toContain('Perfiles')
    expect(s.text()).not.toContain('Sincronizar entre móviles')
    expect(s.text()).not.toContain('Sync (debug)')
    s.unmount()
  })

  it('aparece con las variables de Supabase y enseña el estado', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-de-prueba')
    const s = await renderSettings()
    expect(s.text()).toContain('Sincronizar entre móviles')
    expect(s.text()).toContain('Desactivada')
    s.unmount()
  })
})
