/** Progreso de la primera subida o descarga: barra indeterminada + recuento si se conoce. */
export function SyncProgress({ label }: { label: string }) {
  return (
    <div className="space-y-3">
      <p role="status" aria-live="polite" className="text-gray-700">{label}</p>
      <div
        role="progressbar"
        aria-label={label}
        className="h-2 rounded-full bg-tinta-100 overflow-hidden"
      >
        <div className="h-full w-1/3 rounded-full bg-tinta-600 animate-pulse" />
      </div>
    </div>
  )
}

