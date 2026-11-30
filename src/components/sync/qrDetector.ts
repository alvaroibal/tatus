import zxingWasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

// Lector de QR: BarcodeDetector nativo si el navegador lo trae con qr_code;
// si no (Safari iOS), el polyfill `barcode-detector`, que solo se descarga aquí.
// El wasm del polyfill se sirve desde la propia app (por defecto lo pediría a
// un CDN, que la CSP de la Fase 5 no permitirá).

export interface QrDetector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>
}

interface NativeDetectorCtor {
  new (opts: { formats: string[] }): QrDetector
  getSupportedFormats(): Promise<string[]>
}

async function nativeDetector(): Promise<QrDetector | null> {
  const Ctor = (globalThis as { BarcodeDetector?: NativeDetectorCtor }).BarcodeDetector
  if (!Ctor) return null
  try {
    const formats = await Ctor.getSupportedFormats()
    return formats.includes('qr_code') ? new Ctor({ formats: ['qr_code'] }) : null
  } catch {
    return null
  }
}

export async function createQrDetector(): Promise<QrDetector> {
  const native = await nativeDetector()
  if (native) return native
  const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill')
  prepareZXingModule({
    overrides: {
      locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? zxingWasmUrl : prefix + path),
    },
  })
  return new BarcodeDetector({ formats: ['qr_code'] })
}
