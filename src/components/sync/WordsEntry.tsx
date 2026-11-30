import { useMemo, useRef, useState } from 'react'
import { wordlist } from '@scure/bip39/wordlists/spanish.js'
import { normalizeWord, phraseToSeed } from '../../sync/crypto'

const COUNT = 12
const MAX_SUGGESTIONS = 4
const MIN_PREFIX = 2

/**
 * Las 12 palabras a mano, con autocompletado de la lista española (BIP39).
 * Pegar la frase entera en una casilla la reparte en las siguientes.
 */
export function WordsEntry({ onSeed, disabled = false }: { onSeed: (seed: Uint8Array) => void; disabled?: boolean }) {
  const [words, setWords] = useState<string[]>(() => Array(COUNT).fill(''))
  const [focused, setFocused] = useState<number | null>(null)
  const [invalid, setInvalid] = useState(false)
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const folded = useMemo(() => wordlist.map(w => [normalizeWord(w), w.normalize('NFC')] as const), [])

  const prefix = focused === null ? '' : normalizeWord(words[focused].trim())
  const suggestions = prefix.length < MIN_PREFIX ? [] : folded
    .filter(([f]) => f.startsWith(prefix) && f !== prefix)
    .slice(0, MAX_SUGGESTIONS)
    .map(([, w]) => w)

  function change(i: number, value: string) {
    setInvalid(false)
    const parts = value.trim().split(/\s+/)
    if (parts.length > 1) {
      // Se ha pegado (parte de) la frase: repartir desde esta casilla.
      setWords(prev => prev.map((w, j) => (j >= i && j - i < parts.length ? parts[j - i] : w)))
      inputs.current[Math.min(i + parts.length, COUNT - 1)]?.focus()
      return
    }
    setWords(prev => prev.map((w, j) => (j === i ? value : w)))
  }

  function pick(word: string) {
    if (focused === null) return
    const i = focused
    setWords(prev => prev.map((w, j) => (j === i ? word : w)))
    inputs.current[i + 1]?.focus()
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      onSeed(phraseToSeed(words.join(' ')))
    } catch {
      setInvalid(true)
    }
  }

  const complete = words.every(w => w.trim())

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-3 grid-rows-4 grid-flow-col gap-2">
        {words.map((w, i) => (
          <label key={i} className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl pl-2 focus-within:ring-2 focus-within:ring-tinta-500">
            <span className="text-xs text-gray-500 tabular-nums w-4 text-right shrink-0">{i + 1}</span>
            <input
              ref={el => { inputs.current[i] = el }}
              value={w}
              aria-label={`Palabra ${i + 1}`}
              onChange={e => change(i, e.target.value)}
              onFocus={() => setFocused(i)}
              autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              className="w-full min-w-0 min-h-11 bg-transparent font-letter text-base px-1 py-2 focus:outline-none"
            />
          </label>
        ))}
      </div>
      <div aria-live="polite" className="flex flex-wrap gap-2 min-h-11">
        {suggestions.map(s => (
          // onMouseDown evita que el input pierda el foco antes del clic.
          <button key={s} type="button" onMouseDown={e => e.preventDefault()} onClick={() => pick(s)}
            className="min-h-11 px-4 rounded-full bg-tinta-50 border border-tinta-100 text-tinta-700 font-letter">
            {s}
          </button>
        ))}
      </div>
      {invalid && <p role="alert" className="text-sm text-red-800">Revisa las palabras: alguna no es correcta</p>}
      <button type="submit" disabled={!complete || disabled}
        className="w-full min-h-11 bg-tinta-600 text-leche rounded-2xl py-3.5 font-semibold text-base disabled:opacity-40 active:bg-tinta-700">
        Unirme
      </button>
    </form>
  )
}
