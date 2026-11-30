import { describe, it, expect, vi } from 'vitest'
import { button, click, render, type } from '../../../test/dom'
import { wordlist } from '@scure/bip39/wordlists/spanish.js'
import { newSeed, normalizeWord, phraseToSeed, seedToPhrase } from '../../../sync/crypto'
import { WordsEntry } from '../WordsEntry'

const inputsOf = (c: HTMLElement) => [...c.querySelectorAll<HTMLInputElement>('input')]

describe('WordsEntry', () => {
  it('12 casillas; pegar la frase entera la reparte y da la seed', async () => {
    const seed = newSeed()
    const onSeed = vi.fn()
    const s = await render(<WordsEntry onSeed={onSeed} />)
    const inputs = inputsOf(s.container)
    expect(inputs).toHaveLength(12)
    await type(inputs[0], seedToPhrase(seed))
    expect(inputsOf(s.container).map(i => i.value)).toEqual(seedToPhrase(seed).split(' '))
    await click(button(s.container, 'Unirme'))
    expect(Array.from(onSeed.mock.calls[0][0] as Uint8Array)).toEqual(Array.from(seed))
    s.unmount()
  })

  it('autocompleta con la lista española (sin acentos)', async () => {
    const s = await render(<WordsEntry onSeed={() => {}} />)
    const [first] = inputsOf(s.container)
    first.focus()
    await type(first, 'aba')
    const options = [...s.container.querySelectorAll('button[type="button"]')].map(b => b.textContent)
    expect(options.length).toBeGreaterThan(0)
    expect(options.every(o => normalizeWord(o ?? '').startsWith('aba'))).toBe(true)
    await click(button(s.container, options[0]!))
    expect(inputsOf(s.container)[0].value).toBe(options[0])
    s.unmount()
  })

  it('una frase que no vale: "Revisa las palabras: alguna no es correcta"', async () => {
    const onSeed = vi.fn()
    const s = await render(<WordsEntry onSeed={onSeed} />)
    // Todas son palabras de la lista, pero el checksum no cuadra (se busca una
    // sustitución que de verdad lo rompa: 1 de cada 16 lo mantendría).
    const words = seedToPhrase(newSeed()).split(' ')
    words[11] = wordlist.find(w => {
      try { phraseToSeed([...words.slice(0, 11), w].join(' ')); return false } catch { return true }
    })!
    await type(inputsOf(s.container)[0], words.join(' '))
    await click(button(s.container, 'Unirme'))
    expect(onSeed).not.toHaveBeenCalled()
    expect(s.text()).toContain('Revisa las palabras: alguna no es correcta')
    s.unmount()
  })
})
