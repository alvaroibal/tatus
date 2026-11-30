import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { BackHeader } from '../../components/ui'
import { PrivacyNote } from '../../components/PrivacyNote'
import { PhraseGrid } from '../../components/sync/PhraseGrid'
import { WhatIsStored } from '../../components/sync/WhatIsStored'
import { getSyncState } from '../../sync/keyStore'
import { seedToPhrase } from '../../sync/crypto'
import { isSyncAvailable, syncNow } from '../../sync/runner'
import { useSyncStatus } from '../../sync/useSyncStatus'
import { pendingText, syncStatusText, type SyncTone } from '../../sync/statusText'
import { confirmDialog } from '../../utils/overlay'

const primary = 'w-full min-h-11 bg-tinta-600 text-leche rounded-2xl py-3.5 font-semibold text-base disabled:opacity-40 active:bg-tinta-700'
const secondary = 'w-full min-h-11 rounded-2xl py-3 font-semibold text-tinta-600 border-2 border-tinta-100 bg-white active:bg-tinta-50'
const row = 'w-full min-h-11 bg-white border border-gray-100 rounded-2xl px-4 py-3.5 flex items-center justify-between text-left text-sm font-medium text-gray-900 active:bg-gray-50'

const DOT: Record<SyncTone, string> = {
  ok: 'bg-fase-crecer',
  busy: 'bg-tinta-400 animate-pulse',
  offline: 'bg-amber-500',
  error: 'bg-red-600',
  off: 'bg-gray-300',
}

export default function SyncSettings() {
  const navigate = useNavigate()
  const status = useSyncStatus()
  const saved = useLiveQuery(async () => (await getSyncState()) ?? null, [])
  const [phrase, setPhrase] = useState<string[] | null>(null)

  if (!isSyncAvailable()) return <Navigate to="/ajustes" replace />
  if (saved === undefined) return null

  const { label, tone } = syncStatusText(status)
  const pending = pendingText(status.pending)

  async function showPhrase() {
    if (!await confirmDialog({
      title: '¿Ver la frase de rescate?',
      message: 'Quien la vea puede abrir todo vuestro archivo. Mírala a solas.',
      confirmLabel: 'Ver la frase',
    })) return
    const state = await getSyncState()
    if (state) setPhrase(seedToPhrase(state.seed).split(' '))
  }

  return (
    <div className="pb-6">
      <BackHeader title="Sincronizar entre móviles" />
      <div className="px-5 space-y-4">
        {!saved?.enabled ? (
          <>
            <p className="text-gray-700 leading-relaxed">
              Tu archivo, en los móviles de los dos. Cifrado: ni nosotros podemos leerlo.
            </p>
            <button onClick={() => navigate('/ajustes/sync/activar')} className={primary}>Activar sincronización</button>
            <p className="text-sm text-gray-500 pt-2">¿Tu pareja ya la usa?</p>
            <button onClick={() => navigate('/ajustes/sync/vincular')} className={secondary}>Unirme con su código</button>
          </>
        ) : (
          <>
            <div className="bg-white border border-gray-100 rounded-2xl p-4">
              <p role="status" className="flex items-center gap-2 text-base font-semibold text-gray-900">
                <span aria-hidden="true" className={`w-2.5 h-2.5 rounded-full shrink-0 ${DOT[tone]}`} />
                {label}
              </p>
              {pending && <p className="text-sm text-gray-500 mt-1 ml-4.5">{pending}</p>}
              {tone === 'error' && status.lastError && <p className="text-sm text-red-800 mt-1 ml-4.5">{status.lastError}</p>}
              {tone === 'offline' && <p className="text-sm text-gray-500 mt-1 ml-4.5">{status.lastError}</p>}
            </div>
            <button onClick={() => void syncNow()} disabled={status.state === 'syncing'} className={primary}>
              Sincronizar ahora
            </button>
            <button onClick={() => navigate('/ajustes/sync/vincular?modo=mostrar')} className={secondary}>
              Añadir el móvil de tu pareja
            </button>
            {phrase ? (
              <div className="space-y-2">
                <PhraseGrid words={phrase} />
                <button onClick={() => setPhrase(null)} className="w-full min-h-11 text-sm text-tinta-600 font-medium">Ocultar la frase</button>
              </div>
            ) : (
              <button onClick={showPhrase} className={row}>
                Ver frase de rescate <span aria-hidden="true" className="text-gray-500">›</span>
              </button>
            )}
          </>
        )}
        <WhatIsStored enabled={!!saved?.enabled} />
        <PrivacyNote className="pt-2" />
      </div>
    </div>
  )
}
