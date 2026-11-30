import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { vi } from 'vitest'

// Utilidades mínimas para tests de pantallas sin @testing-library
// (mismo patrón que src/sync/__tests__/useSyncStatus.test.tsx).

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

/** localStorage en memoria (jsdom de Vitest no siempre lo trae completo). Devuelve el almacén para inspeccionarlo. */
export function stubLocalStorage(): Map<string, string> {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v) },
    removeItem: (k: string) => { store.delete(k) },
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size },
  })
  return store
}

export interface Screen {
  container: HTMLElement
  root: Root
  text(): string
  unmount(): void
}

export async function render(ui: ReactNode): Promise<Screen> {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  await act(async () => root.render(ui))
  await settle()
  return {
    container,
    root,
    text: () => container.textContent ?? '',
    unmount: () => {
      act(() => root.unmount())
      container.remove()
    },
  }
}

/** Deja correr promesas, liveQuery y temporizadores cortos. */
export async function settle(rounds = 5): Promise<void> {
  for (let i = 0; i < rounds; i++) await act(() => new Promise(r => setTimeout(r, 20)))
}

/** Espera a que se cumpla una condición observable (no "lo que tarde"). */
export async function waitUntil(check: () => boolean, timeoutMs = 5000): Promise<void> {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('waitUntil: tiempo agotado')
    await settle(1)
  }
}

/** Botón (o enlace) cuyo texto accesible contiene `label`. */
export function button(container: HTMLElement, label: string | RegExp): HTMLButtonElement {
  const all = [...container.querySelectorAll<HTMLButtonElement>('button, a')]
  const found = all.find(b => {
    const name = b.getAttribute('aria-label') ?? b.textContent ?? ''
    return typeof label === 'string' ? name.includes(label) : label.test(name)
  })
  if (!found) throw new Error(`No hay botón "${String(label)}"`)
  return found
}

export async function click(el: HTMLElement): Promise<void> {
  await act(async () => { el.click() })
  await settle()
}

/** Escribe en un input controlado de React. */
export async function type(input: HTMLInputElement, value: string): Promise<void> {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  await act(async () => {
    setter.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
