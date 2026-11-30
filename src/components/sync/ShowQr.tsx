import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { getSyncState } from '../../sync/keyStore'
import { encodeQr } from '../../sync/crypto'
import { buildQr, type QrMatrix } from './qrMatrix'

/** El QR se cierra solo pasado este tiempo. */
export const QR_LIFETIME_MS = 2 * 60 * 1000
const QUIET = 4 // margen blanco de 4 módulos que pide el estándar

/**
 * Móvil A: QR a pantalla completa para que la pareja lo escanee (US-3).
 * El secreto solo existe en memoria mientras se ve: no va a la URL, ni al
 * historial, ni a localStorage. Se cierra a los 2 minutos, al salir de la
 * pantalla o si la app pasa a segundo plano.
 */
export function ShowQr() {
  const navigate = useNavigate()
  const saved = useLiveQuery(async () => (await getSyncState()) ?? null, [])
  const [qr, setQr] = useState<QrMatrix | null>(null)
  const [failed, setFailed] = useState(false)
  const seed = saved?.enabled ? saved.seed : null

  useEffect(() => {
    if (!seed) return
    let alive = true
    buildQr(encodeQr(seed))
      .then(m => { if (alive) setQr(m) })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [seed])

  useEffect(() => {
    const close = () => navigate('/ajustes/sync', { replace: true })
    const timer = setTimeout(close, QR_LIFETIME_MS)
    const onVisibility = () => { if (document.visibilityState === 'hidden') close() }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [navigate])

  if (saved === undefined) return null
  if (!seed) return <Navigate to="/ajustes/sync" replace />

  const box = qr ? qr.size + QUIET * 2 : 0

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="qr-title"
      className="fixed inset-0 z-50 bg-tinta-600 text-leche flex flex-col items-center justify-center px-6 py-10 overflow-y-auto">
      <h1 id="qr-title" className="text-2xl font-bold text-leche text-center mb-2">Añadir el móvil de tu pareja</h1>
      <p className="text-center text-tinta-100 mb-6 max-w-xs">
        En su móvil: <span className="font-semibold text-leche">Mi pareja ya usa Tatuś</span> en la bienvenida,
        o Ajustes › Sincronizar entre móviles › Unirme con su código.
      </p>
      <div className="bg-white rounded-3xl p-3 w-full max-w-[19rem] aspect-square flex items-center justify-center">
        {qr ? (
          <svg viewBox={`${-QUIET} ${-QUIET} ${box} ${box}`} className="w-full h-full" shapeRendering="crispEdges"
            role="img" aria-label="Código QR para unir el móvil de tu pareja">
            <rect x={-QUIET} y={-QUIET} width={box} height={box} fill="#FFFFFF" />
            <path d={qr.path} fill="#0C1124" />
          </svg>
        ) : (
          <p role="status" className="text-tinta-600 text-sm text-center px-4">
            {failed ? 'No se ha podido crear el código. Vuelve a intentarlo.' : 'Preparando el código…'}
          </p>
        )}
      </div>
      <p className="mt-6 font-semibold text-yema text-center">Enséñalo solo a tu pareja, en persona.</p>
      <p className="mt-1 text-sm text-tinta-100 text-center">Se cerrará solo en 2 minutos.</p>
      <button onClick={() => navigate('/ajustes/sync', { replace: true })}
        className="mt-8 min-h-11 px-8 rounded-2xl bg-leche text-tinta-600 font-semibold">
        Cerrar
      </button>
    </div>
  )
}
