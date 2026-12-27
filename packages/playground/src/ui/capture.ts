import { createElement, createRef } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { BloubBot, type BloubBotHandle, type Block, type StateId } from '@twist-space/react-bloub'
import { gifAnime, gifIndexe, indexe, nouvellePalette, recense, svgAnime } from './anime'
import { arrete, DEMI_ECRAN, sansCommentaires, viewBoxExport } from './export'

export function svgAutonome(svg: SVGSVGElement, taille: number, viewBox = viewBoxExport()) {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.removeAttribute('class')
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('viewBox', viewBox)
  clone.setAttribute('width', String(taille))
  clone.setAttribute('height', String(taille))
  return sansCommentaires(new XMLSerializer().serializeToString(clone))
}

async function dessine(
  markup: string,
  taille: number,
  canvas: HTMLCanvasElement,
  fond: string | null = null
) {
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()

    canvas.width = taille
    canvas.height = taille
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas indisponible')
    ctx.clearRect(0, 0, taille, taille)
    if (fond) {
      ctx.fillStyle = fond
      ctx.fillRect(0, 0, taille, taille)
    }
    ctx.drawImage(img, 0, 0, taille, taille)
    return ctx
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function versPng(markup: string, taille: number): Promise<Blob> {
  const canvas = document.createElement('canvas')
  await dessine(markup, taille, canvas)
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('encodage png impossible'))),
      'image/png'
    )
  })
}

export function telecharge(blob: Blob, nom: string) {
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = nom
    a.click()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
}

export function copiePossible() {
  if (typeof ClipboardItem === 'undefined') return false
  if (!navigator.clipboard?.write) return false
  return ClipboardItem.supports?.('image/png') ?? true
}

export async function copie(blob: Promise<Blob>) {
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
}

export async function copieTexte(texte: string) {
  await navigator.clipboard.writeText(texte)
}

export type Avancement = (fait: number, total: number) => void

export interface ReglagesBot {
  shape: string
  color: string
  expression: string
}

function offscreenHost() {
  const hote = document.createElement('div')
  hote.style.cssText = 'position:fixed;left:-99999px;top:0;width:0;height:0;overflow:hidden'
  document.body.appendChild(hote)
  return hote
}

export async function sequenceDuBot<T>(
  reglages: ReglagesBot,
  taille: number,
  nombre: number,
  pas: number,
  lis: (svg: SVGSVGElement, index: number) => T | Promise<T>,
  paper?: string
): Promise<T[]> {
  const hote = offscreenHost()
  const root = createRoot(hote)
  const handle = createRef<BloubBotHandle>()

  flushSync(() => {
    root.render(
      createElement(BloubBot, {
        ...reglages,
        size: taille,
        frozenAt: 0,
        ...(paper ? { paper } : {}),
        ref: handle
      })
    )
  })

  try {
    const out: T[] = []
    for (let i = 0; i < nombre; i++) {
      handle.current!.sample(i * pas)
      const svg = hote.querySelector('svg')
      if (!svg) throw new Error('bot hors ecran non rendu')
      out.push(await lis(svg, i))
    }
    return out
  } finally {
    root.unmount()
    hote.remove()
  }
}

export interface LecteurHorsEcran {
  rendre: (t: number) => Promise<SVGSVGElement>
  ferme: () => void
}

export async function ouvreCycle(
  reglages: ReglagesBot,
  blocs: Block[],
  taille: number,
  paper?: string
): Promise<LecteurHorsEcran> {
  const hote = offscreenHost()
  const root = createRoot(hote)
  const handle = createRef<BloubBotHandle>()

  flushSync(() => {
    root.render(
      createElement(BloubBot, {
        ...reglages,
        size: taille,
        cycle: blocs,
        state: (blocs[0]?.state ?? 'idle') as StateId,
        frozenAt: 0,
        ...(paper ? { paper } : {}),
        ref: handle
      })
    )
  })

  const svg = hote.querySelector('svg')
  if (!svg || !handle.current) {
    root.unmount()
    hote.remove()
    throw new Error('bot hors ecran non rendu')
  }

  return {
    rendre: async (t: number) => {
      handle.current!.rendAt(t)
      return hote.querySelector('svg')!
    },
    ferme: () => {
      root.unmount()
      hote.remove()
    }
  }
}

export async function cycleVersMp4(
  reglages: ReglagesBot,
  blocs: Block[],
  taille: number,
  images: number,
  pas: number,
  fond: string,
  avance?: Avancement,
  signal?: AbortSignal
): Promise<Blob> {
  const { versMp4 } = await import('./video')
  const canvas = document.createElement('canvas')
  const lecteur = await ouvreCycle(reglages, blocs, taille, fond)
  try {
    return await versMp4(
      canvas,
      images,
      Math.round(1 / pas),
      async (i) => {
        const svg = await lecteur.rendre(i * pas)
        await dessine(svgAutonome(svg, taille, viewBoxExport(DEMI_ECRAN)), taille, canvas, fond)
      },
      avance,
      signal
    )
  } finally {
    lecteur.ferme()
  }
}

export async function cycleVersGif(
  reglages: ReglagesBot,
  blocs: Block[],
  taille: number,
  images: number,
  pas: number,
  fond: string | null,
  avance?: Avancement,
  signal?: AbortSignal
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  const vue = viewBoxExport(DEMI_ECRAN)
  const lecteur = await ouvreCycle(reglages, blocs, taille, fond ?? undefined)

  const passe = async (lis: (index: number, pixels: Uint8ClampedArray) => void) => {
    for (let i = 0; i < images; i++) {
      arrete(signal)
      const svg = await lecteur.rendre(i * pas)
      const ctx = await dessine(svgAutonome(svg, taille, vue), taille, canvas, fond)
      lis(i, ctx.getImageData(0, 0, taille, taille).data)
    }
  }

  try {
    const palette = nouvellePalette()
    await passe((i, pixels) => {
      recense(palette, pixels)
      avance?.(i + 1, images * 2)
    })

    const morceaux: Uint8Array[] = []
    await passe((i, pixels) => {
      morceaux.push(indexe(palette, pixels))
      avance?.(images + i + 1, images * 2)
    })

    return new Blob([gifIndexe(palette, morceaux, taille, taille, Math.round(pas * 1000))], {
      type: 'image/gif'
    })
  } finally {
    lecteur.ferme()
  }
}

function matricesDesYeux(svg: SVGSVGElement) {
  return [...svg.querySelectorAll('[data-bloub-eyes] [transform], mask [transform]')].map(
    (e) => e.getAttribute('transform')!
  )
}

export async function versSvgAnime(
  reglages: ReglagesBot,
  taille: number,
  nombre: number,
  pas: number
): Promise<Blob> {
  let base = ''
  const matrices = await sequenceDuBot(reglages, taille, nombre, pas, (svg, i) => {
    if (i === 0) base = svgAutonome(svg, taille)
    return matricesDesYeux(svg)
  })
  const markup = svgAnime(base, matrices, +((nombre - 1) * pas).toFixed(3))
  return new Blob([markup], { type: 'image/svg+xml' })
}

export async function versGifAnime(
  reglages: ReglagesBot,
  taille: number,
  nombre: number,
  pas: number,
  fond: string | null = null
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  const images = await sequenceDuBot(
    reglages,
    taille,
    nombre,
    pas,
    async (svg) => {
      const ctx = await dessine(svgAutonome(svg, taille), taille, canvas, fond)
      return ctx.getImageData(0, 0, taille, taille).data
    },
    fond ?? undefined
  )
  return new Blob([gifAnime(images, taille, taille, Math.round(pas * 1000))], { type: 'image/gif' })
}
