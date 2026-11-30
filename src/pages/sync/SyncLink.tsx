import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BackHeader } from '../../components/ui'
import { ShowQr } from '../../components/sync/ShowQr'
import { QrScanner } from '../../components/sync/QrScanner'
import { WordsEntry } from '../../components/sync/WordsEntry'
import { joinSync, syncErrorMessage } from '../../sync/runner'

// Vincular: ?modo=mostrar → QR para el móvil de tu pareja (móvil A).
// Sin modo → unirse escaneando o escribiendo la frase (móvil B).

export default function SyncLink() {
  const [params] = useSearchParams()
  if (params.get('modo') === 'mostrar') return <ShowQr />
  return <Join />
}

type Step = 'scan' | 'words' | 'joining'

function Join() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('scan')
  const [error, setError] = useState<string | null>(null)

  async function join(seed: Uint8Array) {
    setStep('joining')
    setError(null)
    try {
      await joinSync(seed)
      navigate('/', { replace: true })
    } catch (e) {
      setError(syncErrorMessage(e))
      setStep('scan')
    }
  }

  return (
    <div className="pb-6">
      <BackHeader title="Unirme al archivo de mi pareja" />
      <div className="px-5 space-y-4">
        {step === 'joining' && <p role="status" className="text-gray-700">Uniéndote al archivo de tu pareja…</p>}
        {step === 'scan' && (
          <>
            <QrScanner onSeed={join} />
            <p className="text-sm text-gray-500 pt-2">¿No funciona la cámara?</p>
            <button onClick={() => setStep('words')}
              className="w-full min-h-11 rounded-2xl py-3 font-semibold text-tinta-600 border-2 border-tinta-100 active:bg-tinta-50">
              Escribir las 12 palabras
            </button>
          </>
        )}
        {step === 'words' && (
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
