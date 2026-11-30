import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BackHeader } from '../../components/ui'
import { ShowQr } from '../../components/sync/ShowQr'
import { QrScanner } from '../../components/sync/QrScanner'
import { joinSync, syncErrorMessage } from '../../sync/runner'

// Vincular: ?modo=mostrar → QR para el móvil de tu pareja (móvil A).
// Sin modo → unirse escaneando o escribiendo la frase (móvil B).

export default function SyncLink() {
  const [params] = useSearchParams()
  if (params.get('modo') === 'mostrar') return <ShowQr />
  return <Join />
}

type Step = 'scan' | 'joining'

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
        {step === 'joining' ? (
          <p role="status" className="text-gray-700">Uniéndote al archivo de tu pareja…</p>
        ) : (
          <QrScanner onSeed={join} />
        )}
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      </div>
    </div>
  )
}
