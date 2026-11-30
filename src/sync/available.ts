// Ligero a propósito: lo usan Ajustes y la Bienvenida sin cargar el runner,
// la cripto ni supabase-js. Las variables se leen en cada llamada (los tests
// las cambian con vi.stubEnv).

let injected = false

/** Lo llama runner.setTransport: con un transporte inyectado (tests) la sync existe aunque falten variables. */
export function markTransportInjected(value: boolean): void {
  injected = value
}

/** Hay VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en este build. */
export function isSyncConfigured(): boolean {
  return !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
}

/** Sin variables de entorno (ni transporte inyectado) la sincronización no está disponible. */
export function isSyncAvailable(): boolean {
  return injected || isSyncConfigured()
}
