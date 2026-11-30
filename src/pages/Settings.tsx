import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCurrentProfile } from '../hooks/useCurrentProfile'
import { BackupSection } from '../components/settings/BackupSection'
import { DebugPanel } from '../components/settings/DebugPanel'
import { FamilySection } from '../components/settings/FamilySection'
import { ProfilesSection } from '../components/settings/ProfilesSection'
import { PrivacyNote } from '../components/PrivacyNote'
import { InstallCard } from '../components/InstallCard'
import { LinkRow } from '../components/ui'
import { PageHeader } from '../components/PageHeader'

// Temporal (Fase 3 de Tatuś Sync): en producción DEV es false y el import() desaparece del build.
const SyncDebug = import.meta.env.DEV ? lazy(() => import('../components/SyncDebug')) : null

declare const __APP_VERSION__: string

export default function Settings() {
  const navigate = useNavigate()
  const { profile, isLoading } = useCurrentProfile()
  const [tapCount, setTapCount] = useState(0)
  const [debugVisible, setDebugVisible] = useState(false)

  if (isLoading || !profile) return null

  // ── Debug tap ───────────────────────────────────────────────────────────

  function handleFooterTap() {
    const next = tapCount + 1
    setTapCount(next)
    if (next >= 10) setDebugVisible(true)
  }

  return (
    <div className="pb-6">
      <PageHeader title="Ajustes" />

      <ProfilesSection profile={profile} />

      {/* Familia */}
      <FamilySection profile={profile} />

      {/* Más */}
      <section className="px-5 mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">Más</p>
        <div className="space-y-2">
          <LinkRow icon="shield" title="Ficha médica" subtitle="Alergias, grupo sanguíneo y teléfonos para urgencias" onClick={() => navigate('/ficha')} />
          <LinkRow icon="star" title="Año en review" subtitle={`Resumen de ${new Date().getFullYear()}`} onClick={() => navigate('/year-review')} />
        </div>
      </section>

      <div className="-mx-0"><InstallCard force /></div>

      <BackupSection />

      <section className="px-5 mb-6">
        <PrivacyNote />
      </section>

      {/* Debug panel */}
      {debugVisible && <DebugPanel profile={profile} />}

      {SyncDebug && <Suspense fallback={null}><SyncDebug /></Suspense>}

      {/* Footer */}
      <button onClick={handleFooterTap} className="w-full px-5 text-center py-2">
        <p className="text-xs text-gray-300">Tatuś — build {__APP_VERSION__}</p>
      </button>
    </div>
  )
}
