/** Las 12 palabras, numeradas, en 3 columnas (1-4, 5-8, 9-12) y en Literata. */
export function PhraseGrid({ words }: { words: string[] }) {
  return (
    <ol
      aria-label="Frase de rescate"
      className="grid grid-cols-3 grid-rows-4 grid-flow-col gap-x-3 gap-y-3 bg-white border border-tinta-100 rounded-2xl p-4"
    >
      {words.map((w, i) => (
        <li key={i} className="flex items-baseline gap-1.5 min-w-0">
          <span className="text-xs text-gray-500 tabular-nums w-5 text-right shrink-0">{i + 1}</span>
          <span className="font-letter text-[17px] text-tinta-900 break-words min-w-0">{w}</span>
        </li>
      ))}
    </ol>
  )
}
