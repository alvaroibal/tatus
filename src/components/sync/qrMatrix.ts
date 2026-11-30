// Matriz del QR con `qrcode` cargado bajo demanda (nunca en el arranque).
// Se pinta como SVG con React: ni canvas, ni data URL, ni innerHTML.

export interface QrMatrix {
  size: number
  /** Trazado SVG de los módulos oscuros, un cuadrado de 1×1 por módulo. */
  path: string
}

export async function buildQr(text: string): Promise<QrMatrix> {
  const { create } = await import('qrcode')
  const { modules } = create(text, { errorCorrectionLevel: 'M' })
  const parts: string[] = []
  for (let y = 0; y < modules.size; y++) {
    for (let x = 0; x < modules.size; x++) {
      if (modules.data[y * modules.size + x]) parts.push(`M${x} ${y}h1v1h-1z`)
    }
  }
  return { size: modules.size, path: parts.join('') }
}
