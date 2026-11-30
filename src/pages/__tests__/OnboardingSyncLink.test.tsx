import { describe, it, expect, vi, afterEach } from 'vitest'
import 'fake-indexeddb/auto'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { button, click, render, stubLocalStorage } from '../../test/dom'
import Onboarding from '../Onboarding'

stubLocalStorage()
afterEach(() => vi.unstubAllEnvs())

const app = () => render(
  <MemoryRouter initialEntries={['/onboarding']}>
    <Routes>
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/ajustes/sync/vincular" element={<p>pantalla de unirse</p>} />
    </Routes>
  </MemoryRouter>,
)

describe('Bienvenida → "Mi pareja ya usa Tatuś"', () => {
  it('no aparece sin servidor', async () => {
    const s = await app()
    expect(s.text()).not.toContain('Mi pareja ya usa Tatuś')
    s.unmount()
  })

  it('con servidor lleva a unirse (SyncLink sin modo)', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-de-prueba')
    const s = await app()
    await click(button(s.container, 'Mi pareja ya usa Tatuś'))
    expect(s.text()).toContain('pantalla de unirse')
    s.unmount()
  })
})
