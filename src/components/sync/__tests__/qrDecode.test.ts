// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import { buildQr } from '../qrMatrix'
import { decodeQr, encodeQr, newSeed } from '../../../sync/crypto'

// Sin cámara en los tests: se pinta el QR tal y como lo enseña ShowQr (módulos
// tinta-900 sobre blanco, margen de 4) en una imagen y se lee con el mismo
// motor que usa el polyfill barcode-detector (zxing-wasm).

const wasm = readFileSync(fileURLToPath(new URL('../../../../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm', import.meta.url)))

function rasterize(size: number, path: string, scale = 8, quiet = 4) {
  const dark = new Set<string>()
  for (const m of path.matchAll(/M(\d+) (\d+)/g)) dark.add(`${m[1]},${m[2]}`)
  const side = (size + quiet * 2) * scale
  const data = new Uint8ClampedArray(side * side * 4)
  for (let py = 0; py < side; py++) {
    for (let px = 0; px < side; px++) {
      const x = Math.floor(px / scale) - quiet
      const y = Math.floor(py / scale) - quiet
      const on = dark.has(`${x},${y}`)
      const i = (py * side + px) * 4
      // tinta-900 (#0C1124) sobre blanco
      data[i] = on ? 0x0c : 0xff
      data[i + 1] = on ? 0x11 : 0xff
      data[i + 2] = on ? 0x24 : 0xff
      data[i + 3] = 255
    }
  }
  return { data, width: side, height: side, colorSpace: 'srgb' as const }
}

describe('QR de vinculación', () => {
  it('el QR que pinta ShowQr se lee y devuelve la misma seed', async () => {
    await prepareZXingModule({ overrides: { wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) }, fireImmediately: true })
    const seed = newSeed()
    const qr = await buildQr(encodeQr(seed))
    const [hit] = await readBarcodes(rasterize(qr.size, qr.path) as ImageData, { formats: ['QRCode'] })
    expect(hit?.text).toBe(encodeQr(seed))
    expect(Array.from(decodeQr(hit.text)!)).toEqual(Array.from(seed))
  })
})
