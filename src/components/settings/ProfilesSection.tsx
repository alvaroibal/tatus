import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type BabyProfile } from '../../db/db'
import { showToast } from '../../utils/toast'
import { deleteProfileData } from '../../utils/importBackup'
import { toInputDate } from '../uiHelpers'
import { confirmDialog } from '../../utils/overlay'

function formatDate(d: Date): string {
  return new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
}

function AddProfileForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (!name.trim() || !birthDate) return
    setSaving(true)
    try {
      const [y, m, d] = birthDate.split('-').map(Number)
      const birthDateObj = new Date(y, m - 1, d)
      await db.transaction('rw', db.profiles, db.appConfig, async () => {
        const newId = Number(await db.profiles.add({
          name: name.trim(),
          birthDate: birthDateObj,
          createdAt: new Date(),
        }))
        await db.appConfig.update(1, { activeProfileId: newId })
      })
      showToast(`Perfil de ${name.trim()} creado.`)
      onDone()
    } catch {
      showToast('No se ha podido crear el perfil. Vuelve a intentarlo.')
    } finally {
      setSaving(false)
    }
  }

  return (
      <div className="bg-tinta-50 rounded-2xl p-4 space-y-3 mt-2">
        <p className="text-xs font-semibold text-tinta-600 uppercase tracking-widest">Nuevo bebé</p>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Nombre"
          className="w-full border border-tinta-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-tinta-400"
          autoFocus
        />
        <input
          type="date"
          value={birthDate}
          onChange={e => setBirthDate(e.target.value)}
          className="w-full border border-tinta-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-tinta-400"
        />
        <p className="text-xs text-tinta-400">Pon la fecha estimada si aún no ha nacido.</p>
        <div className="flex gap-2">
          <button
            onClick={handleSave}
            disabled={saving || !name.trim() || !birthDate}
            className="flex-1 bg-tinta-600 text-white rounded-xl py-2 text-sm font-semibold disabled:opacity-40"
          >
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
          <button
            onClick={onDone}
            className="px-4 py-2 text-sm text-gray-500"
          >
            Cancelar
          </button>
        </div>
      </div>
    )
  }

  /** Perfiles: cambiar de bebé, editar la fecha del activo, añadir y borrar. */
  export function ProfilesSection({ profile }: { profile: BabyProfile }) {
    const [editingDate, setEditingDate] = useState(false)
    const [newDateStr, setNewDateStr] = useState('')
    const [showAddForm, setShowAddForm] = useState(false)

    const allProfiles = useLiveQuery(() => db.profiles.toArray(), [])
    const activeId = profile.id

    async function handleSwitch(p: BabyProfile) {
      if (p.id === activeId) return
      try {
        await db.appConfig.update(1, { activeProfileId: p.id! })
      } catch {
        showToast('No se ha podido cambiar de perfil. Vuelve a intentarlo.')
      }
    }

    async function handleDeleteProfile(p: BabyProfile) {
      if ((allProfiles?.length ?? 0) <= 1) {
        showToast('No puedes borrar el único perfil.')
        return
      }
      if (!await confirmDialog({
        title: `¿Borrar el perfil de ${p.name}?`,
        message: 'Se borrarán también su diario, sus cartas, sus medidas y su registro. No se podrá recuperar.',
        confirmLabel: 'Borrar perfil',
        danger: true,
      })) return
      try {
        await deleteProfileData(p.id!)
        if (p.id === activeId) {
          const remaining = (allProfiles ?? []).filter(x => x.id !== p.id)
          if (remaining.length) await db.appConfig.update(1, { activeProfileId: remaining[0].id! })
        }
        showToast(`Perfil de ${p.name} borrado.`)
      } catch {
        showToast('No se ha podido borrar el perfil. Vuelve a intentarlo.')
      }
    }

    // ── Date edit ───────────────────────────────────────────────────────────

    async function handleDateSave() {
      if (!newDateStr || !profile.id) return
      const [y, m, d] = newDateStr.split('-').map(Number)
      try {
        const birthDate = new Date(y, m - 1, d)
        await db.profiles.update(profile.id, {
          birthDate,
          // Una fecha pasada significa que ya ha nacido
          phase: birthDate <= new Date() ? undefined : 'expecting',
        })
        showToast('Fecha actualizada')
        setEditingDate(false)
      } catch {
        showToast('No se ha podido cambiar la fecha. Vuelve a intentarlo.')
      }
    }

    const birthDateInput = toInputDate(profile.birthDate)

    return (
    <section className="px-5 mb-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">Perfiles</p>
      <div className="space-y-2">
        {(allProfiles ?? []).map(p => (
          <div
            key={p.id}
            className={`flex items-center gap-3 rounded-2xl p-4 ${
              p.id === activeId ? 'bg-tinta-50 border border-tinta-100' : 'bg-white border border-gray-100'
            }`}
          >
            <button
              onClick={() => handleSwitch(p)}
              className="flex-1 text-left min-w-0"
            >
              <div className="flex items-center gap-2">
                <p className={`text-sm font-semibold ${p.id === activeId ? 'text-tinta-700' : 'text-gray-800'}`}>
                  {p.name}
                </p>
                {p.id === activeId && (
                  <span className="text-xs bg-tinta-600 text-white px-2 py-0.5 rounded-full">activo</span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">{formatDate(p.birthDate)}</p>
            </button>
            {/* Edit birthDate — only active profile */}
            {p.id === activeId && !editingDate && (
              <button onClick={() => setEditingDate(true)} className="text-xs text-tinta-500 shrink-0">
                Editar fecha
              </button>
            )}
            {/* Delete — not last profile */}
            {(allProfiles?.length ?? 0) > 1 && (
              <button onClick={() => handleDeleteProfile(p)} className="text-xs text-red-400 shrink-0">
                Borrar
              </button>
            )}
          </div>
        ))}

        {/* Edit birthDate inline */}
        {editingDate && (
          <div className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-2">
            <input
              type="date"
              defaultValue={birthDateInput}
              onChange={e => setNewDateStr(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm flex-1"
            />
            <button onClick={handleDateSave} className="text-tinta-600 text-sm font-medium">OK</button>
            <button onClick={() => setEditingDate(false)} className="text-gray-500 text-sm">✕</button>
          </div>
        )}

        {showAddForm ? (
          <AddProfileForm onDone={() => setShowAddForm(false)} />
        ) : (
          <button
            onClick={() => setShowAddForm(true)}
            className="w-full py-3 text-sm text-tinta-600 font-medium rounded-2xl border-2 border-dashed border-tinta-100"
          >
            + Añadir bebé
          </button>
        )}
      </div>
    </section>
  )
}
