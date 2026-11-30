import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import 'fake-indexeddb/auto'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { button, click, render, stubLocalStorage, waitUntil } from '../../../test/dom'
import { MemoryServer, MemoryTransport } from '../../../sync/memoryTransport'
import { joinSync, setTransport, stopSync } from '../../../sync/runner'
import { clearSyncState, getSyncState } from '../../../sync/keyStore'
import { encodeQr, newSeed } from '../../../sync/crypto'
import SyncLink from '../SyncLink'

// Sin cámara real: getUserMedia y BarcodeDetector son de mentira. Se comprueba
// que la cámara solo se pide al pulsar "Escanear", que el QR llega a joinSync y
// que las pistas se detienen.

vi.mock('../../../sync/runner', async orig => {
  const real = await orig<typeof import('../../../sync/runner')>()
  return { ...real, joinSync: vi.fn(real.joinSync) }
})

stubLocalStorage()
const stopTrack = vi.fn()
const getUserMedia = vi.fn(async () => ({ getTracks: () => [{ stop: stopTrack }] }) as unknown as MediaStream)
let qrText = ''

class FakeDetector {
  static async getSupportedFormats() { return ['qr_code'] }
  async detect() { return [{ rawValue: qrText }] }
}

beforeEach(async () => {
  setTransport(new MemoryTransport(new MemoryServer()))
  await clearSyncState()
  stopTrack.mockClear()
  getUserMedia.mockClear()
  vi.stubGlobal('BarcodeDetector', FakeDetector)
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
})
afterEach(() => stopSync())

const app = () => render(
  <MemoryRouter initialEntries={['/ajustes/sync/vincular']}>
    <Routes>
      <Route path="/ajustes/sync/vincular" element={<SyncLink />} />
      <Route path="/" element={<p>inicio</p>} />
      <Route path="/onboarding" element={<p>bienvenida</p>} />
    </Routes>
  </MemoryRouter>,
)

describe('SyncLink: unirse escaneando', () => {
  it('la cámara se pide al pulsar Escanear; el QR llama a joinSync y se apaga la cámara', async () => {
    const seed = newSeed()
    qrText = encodeQr(seed)
    const s = await app()
    expect(getUserMedia).not.toHaveBeenCalled()
    await click(button(s.container, 'Escanear'))
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: { ideal: 'environment' } }, audio: false })
    await waitUntil(() => vi.mocked(joinSync).mock.calls.length > 0)
    expect(Array.from(vi.mocked(joinSync).mock.calls[0][0])).toEqual(Array.from(seed))
    expect(stopTrack).toHaveBeenCalled()
    s.unmount()
  })

  it('un QR que no es de Tatuś no une a nada', async () => {
    vi.mocked(joinSync).mockClear()
    qrText = 'https://example.com'
    const s = await app()
    await click(button(s.container, 'Escanear'))
    await waitUntil(() => s.text().includes('Ese código no es de Tatuś'))
    expect(joinSync).not.toHaveBeenCalled()
    expect(await getSyncState()).toBeUndefined()
    s.unmount()
    expect(stopTrack).toHaveBeenCalled() // al salir de la pantalla
  })

  it('con el permiso denegado ofrece escribir las palabras', async () => {
    getUserMedia.mockRejectedValueOnce(Object.assign(new Error('no'), { name: 'NotAllowedError' }))
    const s = await app()
    await click(button(s.container, 'Escanear'))
    await waitUntil(() => s.text().includes('No hay permiso para usar la cámara'))
    s.unmount()
  })
})
