import { useSearchParams } from 'react-router-dom'
import { BackHeader } from '../../components/ui'
import { ShowQr } from '../../components/sync/ShowQr'

// Vincular: ?modo=mostrar → QR para el móvil de tu pareja (móvil A).
// Sin modo → unirse escaneando o escribiendo la frase (móvil B).

export default function SyncLink() {
  const [params] = useSearchParams()
  if (params.get('modo') === 'mostrar') return <ShowQr />
  return (
    <div className="pb-6">
      <BackHeader title="Unirme al archivo de mi pareja" />
    </div>
  )
}
