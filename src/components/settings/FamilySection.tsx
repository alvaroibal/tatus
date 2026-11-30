import { useState } from 'react'
import { db, type BabyProfile } from '../../db/db'
import { showToast } from '../../utils/toast'
import { useAppConfig } from '../../hooks/useAppConfig'
import { REGIONS } from '../../data/regions'
import { confirmDialog } from '../../utils/overlay'

/** Familia: nombres, quién usa el móvil, comunidad, sexo y etapa del perfil activo. */
export function FamilySection({ profile }: { profile: BabyProfile }) {
  const config = useAppConfig()
  const [partner, setPartner] = useState<string | null>(null)
  const [babyName, setBabyName] = useState<string | null>(null)
  const value = partner ?? config?.partnerName ?? ''

  async function saveName() {
    if (babyName === null || !babyName.trim()) return setBabyName(null)
    await db.profiles.update(profile.id!, { name: babyName.trim() })
    showToast('Nombre actualizado')
    setBabyName(null)
  }

  async function savePartner() {
    if (partner === null) return
    await db.appConfig.update(1, { partnerName: partner.trim() || undefined })
    showToast('Guardado')
    setPartner(null)
  }

  async function setSex(sex: BabyProfile['sex']) {
    await db.profiles.update(profile.id!, { sex })
  }

  async function setTrying(trying: boolean) {
    if (trying) {
      if (!await confirmDialog({ title: '¿Volver a "buscando bebé"?', message: 'La fecha probable dejará de usarse hasta que vuelvas a calcularla.', confirmLabel: 'Volver' })) return
      await db.profiles.update(profile.id!, { phase: 'trying' })
    } else {
      await db.profiles.update(profile.id!, { phase: 'expecting' })
    }
  }

  return (
    <section className="px-5 mb-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">Familia</p>
      <div className="bg-white border border-gray-100 rounded-2xl p-4 space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Nombre del bebé</label>
          <input value={babyName ?? profile.name} onChange={e => setBabyName(e.target.value)} onBlur={saveName}
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-tinta-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Nombre de tu pareja</label>
          <div className="flex gap-2">
            <input value={value} onChange={e => setPartner(e.target.value)} onBlur={savePartner} placeholder="tu pareja"
              className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-tinta-500" />
          </div>
          <p className="text-xs text-gray-500 mt-1">Se usa en los consejos del embarazo.</p>
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1">Quién usa este móvil</p>
          <div className="flex gap-2">
            {([['papa', 'Papá / pareja'], ['mama', 'Mamá']] as const).map(([k, l]) => (
              <button key={k} onClick={() => db.appConfig.update(1, { role: k })}
                className={`flex-1 text-sm rounded-xl py-2.5 border ${(config?.role ?? 'papa') === k ? 'bg-tinta-50 border-tinta-200 text-tinta-700 font-semibold' : 'border-gray-200 text-gray-600'}`}>
                {l}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-1">Adapta los textos del embarazo. Cada móvil tiene el suyo.</p>
        </div>
        <div>
          <label htmlFor="region" className="block text-xs font-medium text-gray-500 mb-1">Comunidad autónoma</label>
          <select id="region" value={profile.region ?? ''} onChange={e => db.profiles.update(profile.id!, { region: e.target.value || undefined })}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-tinta-500">
            <option value="">Sin indicar</option>
            {REGIONS.map(r => <option key={r.code} value={r.code}>{r.name}</option>)}
          </select>
          <p className="text-xs text-gray-500 mt-1">Para el calendario de vacunas y las ayudas.</p>
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1">Sexo de {profile.name} (para percentiles)</p>
          <div className="flex gap-2">
            {([['boy', 'Niño'], ['girl', 'Niña'], [undefined, 'Sin indicar']] as const).map(([k, l]) => (
              <button key={l} onClick={() => setSex(k)}
                className={`flex-1 text-xs rounded-xl py-2 border ${profile.sex === k ? 'bg-tinta-50 border-tinta-200 text-tinta-700 font-semibold' : 'border-gray-200 text-gray-500'}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1">Etapa</p>
          {profile.phase === 'trying' ? (
            <button onClick={() => setTrying(false)} className="text-sm text-tinta-600">Ya estamos embarazados → usa la calculadora de fecha de parto</button>
          ) : new Date(profile.birthDate) > new Date() ? (
            <button onClick={() => setTrying(true)} className="text-sm text-gray-500">Volver a "buscando bebé"</button>
          ) : (
            <p className="text-sm text-gray-500">Nacido/a. Usa "Editar fecha" para corregir la fecha de nacimiento.</p>
          )}
        </div>
      </div>
    </section>
  )
}
