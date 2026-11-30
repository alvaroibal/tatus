// "¿Hay un ciclo de sincronización en marcha?" sin cargar el runner.
// El runner lo marca; useSyncStatus lo lee con useSyncExternalStore.

let active = false
const listeners = new Set<() => void>()

export function setSyncing(value: boolean): void {
  active = value
  listeners.forEach(l => l())
}

export function isSyncing(): boolean {
  return active
}

/** Avisa al empezar y al terminar un ciclo. */
export function subscribeSyncing(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
