import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type BabyProfile } from '../../db/db'
import { toInputDate } from '../uiHelpers'

declare const __APP_VERSION__: string

/** Panel oculto (10 toques en el pie de Ajustes): recuentos y almacenamiento. */
export function DebugPanel({ profile }: { profile: BabyProfile }) {
  const [storage, setStorage] = useState<{ used: number; quota: number } | null>(null)

  const counts = useLiveQuery(async () => ({
    profiles: await db.profiles.count(),
    diaryEntries: await db.diaryEntries.count(),
    growthRecords: await db.growthRecords.count(),
    futureLetters: await db.futureLetters.count(),
    entryPhotos: await db.entryPhotos.count(),
    careLogs: await db.careLogs.count(),
    appointments: await db.appointments.count(),
    checks: await db.checks.count(),
  }), [])

  async function fetchStorage() {
    try {
      const est = await navigator.storage.estimate()
      setStorage({ used: est.usage ?? 0, quota: est.quota ?? 0 })
    } catch {
      setStorage(null)
    }
  }

  function mb(bytes: number) { return (bytes / 1048576).toFixed(1) + ' MB' }

  return (
    <div className="mx-5 mb-6 bg-gray-900 rounded-2xl p-4 text-xs text-green-400 font-mono space-y-1">
      <p className="text-gray-500 mb-2">— debug panel —</p>
      <p>profile: {profile.name} (id={profile.id})</p>
      <p>birthDate: {toInputDate(profile.birthDate)} · phase: {profile.phase ?? '—'}</p>
      <p>build: {__APP_VERSION__}</p>
      {counts && <>
        <p>profiles: {counts.profiles}</p>
        <p>diaryEntries: {counts.diaryEntries}</p>
        <p>growthRecords: {counts.growthRecords}</p>
        <p>futureLetters: {counts.futureLetters}</p>
        <p>entryPhotos: {counts.entryPhotos}</p>
        <p>careLogs: {counts.careLogs}</p>
        <p>appointments: {counts.appointments}</p>
        <p>checks: {counts.checks}</p>
      </>}
      {storage
        ? <p>storage: {mb(storage.used)} / {mb(storage.quota)}</p>
        : <button onClick={fetchStorage} className="text-yema underline">medir storage</button>
      }
    </div>
  )
}
