import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { BackHeader } from '../../components/ui'
import { ShowQr } from '../../components/sync/ShowQr'
import { QrScanner } from '../../components/sync/QrScanner'
import { WordsEntry } from '../../components/sync/WordsEntry'
import { SyncProgress } from '../../components/sync/SyncProgress'
import { getSyncState } from '../../sync/keyStore'
import { joinSync, syncErrorMessage, syncNow } from '../../sync/runner'
import { activateReceivedProfile, localProfileUids } from '../../sync/joinProfile'
import { confirmDialog } from '../../utils/overlay'

// Vincular: ?modo=mostrar → QR para el móvil de tu pareja (móvil A).
// Sin modo → unirse escaneando o escribiendo la frase (móvil B).

export default function SyncLink() {
  const [params] = useSearchParams()
  if (params.get('modo') === 'mostrar') return <ShowQr />
  return <Join />
}

type Step = 'scan' | 'words' | 'joining' | 'pending'

const secondary = 'w-full min-h-11 rounded-2xl py-3 font-semibold text-tinta-600 border-2 border-tinta-100 active:bg-tinta-50'

function Join() {
  const navigate = useNavigate()
  const saved = useLiveQuery(async () => (await getSyncState()) ?? null, [])
  const [step, setStep] = useState<Step>('scan')
  const [error, setError] = useState<string | null>(null)
  const [before, setBefore] = useState<Set<string | undefined>>(new Set())

  /** Tras descargar: abrir el primer perfil recibido e ir a Inicio. */
  async function finish(known: Set<string | undefined>, failed: boolean) {
    if (await activateReceivedProfile(known) !== null) {
      navigate('/', { replace: true })
      return
    }
    const state = await getSyncState()
    setError(failed ? (state?.lastError ?? syncErrorMessage(null)) : 'El archivo de tu pareja aún está vacío.')
    setStep('pending')
  }

  async function join(seed: Uint8Array) {
    setError(null)
    const known = await localProfileUids()
    if (known.size > 0 && !await confirmDialog({
      title: '¿Unir los datos de este móvil?',
      message: 'Los datos de este móvil se combinarán con los de tu pareja.',
      confirmLabel: 'Unir',
    })) return
    setBefore(known)
    setStep('joining')
    try {
      const res = await joinSync(seed)
      await finish(known, res.status === 'error')
    } catch (e) {
      setError(syncErrorMessage(e))
      setStep('scan')
    }
  }

  async function retry() {
    setError(null)
    setStep('joining')
    const res = await syncNow()
    await finish(before, res.status === 'error')
  }

  if (saved === undefined) return null
  // Ya en una familia (y no es la unión que se está haciendo ahora): no se cambia de familia aquí.
  const alreadyIn = saved?.enabled && (step === 'scan' || step === 'words')

  return (
    <div className="pb-6">
      <BackHeader title="Unirme al archivo de mi pareja" />
      <div className="px-5 space-y-4">
        {alreadyIn && (
          <>
            <p className="text-gray-700">Este móvil ya está sincronizado con el archivo de vuestra familia.</p>
            <button onClick={() => navigate('/ajustes/sync', { replace: true })} className={secondary}>Ver la sincronización</button>
          </>
        )}
        {step === 'joining' && <SyncProgress label="Descargando los recuerdos de tu pareja…" />}
        {step === 'pending' && (
          <button onClick={retry} className={secondary}>Volver a intentarlo</button>
        )}
        {!alreadyIn && step === 'scan' && (
          <>
            <QrScanner onSeed={join} />
            <p className="text-sm text-gray-500 pt-2">¿No funciona la cámara?</p>
            <button onClick={() => setStep('words')} className={secondary}>Escribir las 12 palabras</button>
          </>
        )}
        {!alreadyIn && step === 'words' && (
          <>
            <p className="text-gray-700">Escribe la frase de rescate de tu pareja, en orden.</p>
            <WordsEntry onSeed={join} />
            <button onClick={() => setStep('scan')} className="w-full min-h-11 text-sm text-tinta-600 font-medium">
              Usar la cámara
            </button>
          </>
        )}
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      </div>
    </div>
  )
}
