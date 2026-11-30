import { useState } from 'react'
import { PrivacyNote } from '../PrivacyNote'
import { deleteFromServer, syncErrorMessage } from '../../sync/runner'
import { confirmDialog } from '../../utils/overlay'
import { showToast } from '../../utils/toast'

/** "Qué se guarda y dónde" (RGPD) y "Borrar mis datos del servidor". */
export function WhatIsStored({ enabled }: { enabled: boolean }) {
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    if (!await confirmDialog({
      title: '¿Borrar vuestros datos del servidor?',
      message: 'Se borra la copia del servidor, fotos incluidas, también para tu pareja. Lo que hay en este móvil no se borra. No se puede deshacer.',
      confirmLabel: 'Borrar del servidor',
      danger: true,
    })) return
    setDeleting(true)
    setError(null)
    try {
      await deleteFromServer()
      showToast('Datos borrados del servidor. Este móvil conserva todo.')
    } catch (e) {
      setError(syncErrorMessage(e))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="what-is-stored"
        className="w-full min-h-11 bg-white border border-gray-100 rounded-2xl px-4 py-3.5 flex items-center justify-between text-left text-sm font-medium text-gray-900 active:bg-gray-50">
        Qué se guarda y dónde
        <span aria-hidden="true" className={`text-gray-500 transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
      </button>
      {open && (
        <section id="what-is-stored" className="mt-2 bg-white border border-gray-100 rounded-2xl p-4 space-y-3 text-sm text-gray-700 leading-relaxed">
          <p>
            <strong className="text-gray-900">Qué viaja.</strong> Una copia de vuestro archivo: perfiles, diario, fotos, cartas,
            medidas, registros, citas y listas. Sale del móvil cerrada con vuestra frase de rescate.
          </p>
          <p>
            <strong className="text-gray-900">Quién puede leerlo.</strong> Solo los móviles que tienen la frase. El servidor no
            puede leerlo, ni nosotros: solo ve bloques ilegibles, cuántos hay, su tamaño y cuándo se subieron.
          </p>
          <p>
            <strong className="text-gray-900">Dónde está.</strong> En un servidor de Supabase en la Unión Europea.
          </p>
          <p>
            <strong className="text-gray-900">Cómo borrarlo.</strong>{' '}
            {enabled
              ? 'Con el botón de abajo se borra todo lo del servidor.'
              : 'Con la sincronización activada, aquí tendrás un botón para borrar todo lo del servidor.'}
            {' '}Lo que hay en tu móvil se queda en tu móvil.
          </p>
          <PrivacyNote />
          {enabled && (
            <button onClick={handleDelete} disabled={deleting}
              className="w-full min-h-11 rounded-2xl py-3 font-semibold text-red-800 border-2 border-red-100 bg-white active:bg-red-50 disabled:opacity-50">
              {deleting ? 'Borrando…' : 'Borrar mis datos del servidor'}
            </button>
          )}
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        </section>
      )}
    </div>
  )
}
