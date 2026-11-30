import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { BackHeader } from '../../components/ui'
import { PhraseGrid } from '../../components/sync/PhraseGrid'
import { SyncProgress } from '../../components/sync/SyncProgress'
import { memories } from '../../sync/statusText'
import { useSyncStatus } from '../../sync/useSyncStatus'
import { getSyncState } from '../../sync/keyStore'
import { newSeed, normalizeWord, seedToPhrase } from '../../sync/crypto'
import { enableSync, syncErrorMessage, type SyncResult } from '../../sync/runner'

// Activar (US-1, US-2): la seed se genera aquí y solo vive en memoria mientras
// se enseña la frase. La familia se crea en el servidor DESPUÉS de acertar dos
// palabras (enableSync(seed)). Nada de esto toca la URL ni localStorage.

type Step = 'phrase' | 'confirm' | 'activating' | 'done'

/** Dos posiciones distintas al azar (0-11), en orden. */
function pickTwo(): [number, number] {
  const r = crypto.getRandomValues(new Uint32Array(2))
  const a = r[0] % 12
  const b = (a + 1 + (r[1] % 11)) % 12
  return a < b ? [a, b] : [b, a]
}

const primary = 'w-full min-h-11 bg-tinta-600 text-leche rounded-2xl py-3.5 font-semibold text-base disabled:opacity-40 active:bg-tinta-700'

export default function SyncSetup() {
  const navigate = useNavigate()
  const saved = useLiveQuery(async () => (await getSyncState()) ?? null, [])
  const status = useSyncStatus()
  const [seed, setSeed] = useState<Uint8Array | null>(() => newSeed())
  const [step, setStep] = useState<Step>('phrase')
  const [asked, setAsked] = useState<[number, number]>([0, 1])
  const [answers, setAnswers] = useState(['', ''])
  const [wrong, setWrong] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SyncResult | null>(null)

  if (saved === undefined) return null
  // Este móvil ya está sincronizado: no se crea otra familia.
  if (saved?.enabled && step === 'phrase') return <Navigate to="/ajustes/sync" replace />

  const words = seed ? seedToPhrase(seed).split(' ') : []

  function startConfirm() {
    setAsked(pickTwo())
    setAnswers(['', ''])
    setWrong(false)
    setStep('confirm')
  }

  async function check(e: React.FormEvent) {
    e.preventDefault()
    const ok = asked.every((pos, i) => normalizeWord(answers[i].trim()) === normalizeWord(words[pos]))
    if (!ok) {
      setWrong(true)
      setStep('phrase')
      return
    }
    await activate()
  }

  async function activate() {
    if (!seed) return
    setStep('activating')
    setError(null)
    try {
      const res = await enableSync(seed)
      setSeed(null) // ya no hace falta en memoria
      setResult(res)
      setStep('done')
    } catch (e) {
      setError(syncErrorMessage(e))
      setStep('confirm')
    }
  }

  if (step === 'done') {
    return (
      <div className="pb-6">
        <BackHeader title="Sincronización activada" />
        <div className="px-5 space-y-4">
          <p className="text-gray-700 leading-relaxed">
            Tu archivo ya está en camino. Ahora puedes añadir el móvil de tu pareja.
          </p>
          {result && result.pushed > 0 && (
            <p className="text-gray-700">{result.pushed === 1 ? 'Se ha subido 1 recuerdo.' : `Se han subido ${memories(result.pushed)}.`}</p>
          )}
          {result?.status === 'error' && (
            <p role="status" className="text-sm text-gray-700">
              {status.lastError ?? 'Algo no se ha subido todavía.'} Lo que falte se subirá solo.
            </p>
          )}
          <p className="text-sm text-gray-500">La copia de seguridad sigue en Ajustes por si la necesitas.</p>
          <button onClick={() => navigate('/ajustes/sync', { replace: true })} className={primary}>Listo</button>
        </div>
      </div>
    )
  }

  if (step === 'activating') {
    return (
      <div className="pb-6">
        <BackHeader title="Activando…" />
        <div className="px-5">
          <SyncProgress label={status.pending > 0 ? `Subiendo ${memories(status.pending)}…` : 'Subiendo tus recuerdos…'} />
        </div>
      </div>
    )
  }

  if (step === 'confirm') {
    return (
      <div className="pb-6">
        <BackHeader title="¿La has apuntado?" subtitle="Escribe estas dos palabras de tu frase." />
        <form onSubmit={check} className="px-5 space-y-4">
          {asked.map((pos, i) => (
            <div key={pos}>
              <label htmlFor={`word-${pos}`} className="block text-sm font-medium text-gray-700 mb-1">
                {i === 0 ? `¿Cuál es la palabra ${pos + 1}?` : `¿Y la ${pos + 1}?`}
              </label>
              <input
                id={`word-${pos}`}
                value={answers[i]}
                onChange={e => setAnswers(prev => prev.map((v, j) => (j === i ? e.target.value : v)))}
                autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                className="w-full min-h-11 border border-gray-200 rounded-xl px-3 py-2.5 text-base font-letter bg-white focus:outline-none focus:ring-2 focus:ring-tinta-500"
              />
            </div>
          ))}
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          <button type="submit" disabled={answers.some(a => !a.trim())} className={primary}>Comprobar y activar</button>
          <button type="button" onClick={() => setStep('phrase')} className="w-full min-h-11 text-sm text-tinta-600 font-medium">
            Volver a ver la frase
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="pb-6">
      <BackHeader title="Tu frase de rescate" />
      <div className="px-5 space-y-5">
        <p className="text-gray-700 leading-relaxed">
          Escríbela en papel y guárdala con el libro de familia. Con ella recuperas todo si perdéis
          los móviles. Nadie más la tiene, ni nosotros.
        </p>
        {wrong && (
          <p role="alert" className="text-sm text-red-800 bg-red-50 border border-red-100 rounded-2xl p-3">
            Esas palabras no coinciden. Vuelve a mirar tu frase con calma.
          </p>
        )}
        <PhraseGrid words={words} />
        <button onClick={startConfirm} className={primary}>Ya la he apuntado</button>
      </div>
    </div>
  )
}
