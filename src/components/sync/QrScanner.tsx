import { useEffect, useRef, useState } from 'react'
import { decodeQr } from '../../sync/crypto'
import { createQrDetector } from './qrDetector'

const SCAN_EVERY_MS = 250

type ScanState = 'idle' | 'starting' | 'scanning' | 'denied' | 'unavailable'

const MESSAGES: Partial<Record<ScanState, string>> = {
  denied: 'No hay permiso para usar la cámara. Puedes escribir las 12 palabras.',
  unavailable: 'No se ha podido abrir la cámara. Puedes escribir las 12 palabras.',
}

/**
 * Cámara trasera para leer el QR del móvil de tu pareja. La cámara solo se pide
 * al pulsar "Escanear" y las pistas se detienen al leer el código o al salir.
 */
export function QrScanner({ onSeed }: { onSeed: (seed: Uint8Array) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const [state, setState] = useState<ScanState>('idle')
  const [foreign, setForeign] = useState(false)

  function stop() {
    clearInterval(timer.current)
    timer.current = undefined
    stream.current?.getTracks().forEach(t => t.stop())
    stream.current = null
    if (video.current) video.current.srcObject = null
  }

  // Al salir de la pantalla: apagar la cámara.
  useEffect(() => stop, [])

  async function start() {
    setState('starting')
    setForeign(false)
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('sin cámara')
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      stream.current = media
      const el = video.current
      if (!el) { stop(); return }
      el.srcObject = media
      await el.play()
      const detector = await createQrDetector()
      setState('scanning')
      let busy = false
      timer.current = setInterval(async () => {
        if (busy || !stream.current) return
        busy = true
        try {
          for (const { rawValue } of await detector.detect(el)) {
            const seed = decodeQr(rawValue)
            if (seed) {
              stop()
              setState('idle')
              onSeed(seed)
              return
            }
            setForeign(true)
          }
        } catch {
          // Un fotograma que no se puede leer: se prueba con el siguiente.
        } finally {
          busy = false
        }
      }, SCAN_EVERY_MS)
    } catch (e) {
      stop()
      setState(e instanceof Error && e.name === 'NotAllowedError' ? 'denied' : 'unavailable')
    }
  }

  const active = state === 'starting' || state === 'scanning'

  return (
    <div className="space-y-3">
      <div className="relative bg-tinta-900 rounded-2xl overflow-hidden aspect-square flex items-center justify-center">
        <video ref={video} muted playsInline aria-hidden="true"
          className={`absolute inset-0 w-full h-full object-cover ${active ? '' : 'hidden'}`} />
        {!active && (
          <button onClick={start} className="relative min-h-11 px-6 py-3 rounded-2xl bg-leche text-tinta-600 font-semibold">
            Escanear
          </button>
        )}
        {active && (
          <p className="absolute bottom-3 inset-x-3 text-center text-sm text-leche bg-tinta-900/80 rounded-xl py-2">
            Apunta al QR de su móvil
          </p>
        )}
      </div>
      {foreign && <p role="status" className="text-sm text-gray-700">Ese código no es de Tatuś. Apunta al QR que enseña el móvil de tu pareja.</p>}
      {MESSAGES[state] && <p role="alert" className="text-sm text-red-800">{MESSAGES[state]}</p>}
    </div>
  )
}
