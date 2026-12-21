// @vitest-environment happy-dom
import { createRef, type ReactElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { SHAPES } from '../bot/skins'
import { BloubBot, type BloubBotHandle } from './bloub-bot'

let host: HTMLDivElement | null = null
let root: ReturnType<typeof createRoot> | null = null

afterEach(() => {
  if (root) {
    flushSync(() => root!.unmount())
    root = null
  }
  host?.remove()
  host = null
})

function mount(element: ReactElement) {
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  flushSync(() => root!.render(element))
  return host
}

describe('BloubBot React component', () => {
  it('renders a frozen deterministic SVG for custom shapes including the 6 added shapes', () => {
    const addedShapes = ['carre', 'losange', 'pentagone', 'fantome', 'meduse', 'pieuvre'] as const
    expect(SHAPES.map((s) => s.id)).toEqual(expect.arrayContaining([...addedShapes]))

    const container = mount(
      <BloubBot state="idle" shape="fantome" color="bleu" expression="heureux" size={160} frozenAt={1} />
    )
    const svg = container.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg!.getAttribute('width')).toBe('160')
    expect(svg!.getAttribute('height')).toBe('160')
    expect(svg!.getAttribute('role')).toBe('img')

    const mask = svg!.querySelector('mask')
    expect(mask).not.toBeNull()
    expect(mask!.querySelectorAll('path').length).toBe(3)
    const fillRect = svg!.querySelector('rect')
    expect(fillRect?.getAttribute('fill')).toBe('#3b93f0')
  })

  it('exposes imperative handle methods (svg, sample, rendAt)', () => {
    const ref = createRef<BloubBotHandle>()
    mount(<BloubBot ref={ref} state="orbit" frozenAt={0} />)

    expect(ref.current).not.toBeNull()
    expect(ref.current!.svg?.tagName.toLowerCase()).toBe('svg')

    const before = ref.current!.svg!.innerHTML
    ref.current!.sample(1.2)
    const afterSample = ref.current!.svg!.innerHTML
    expect(afterSample).not.toBe(before)

    ref.current!.rendAt(3.5)
    expect(ref.current!.svg!.querySelector('mask')).not.toBeNull()
  })

  it('keeps a standalone state prop without resetting it to idle on mount', () => {
    const onStateChange: string[] = []
    const ref = createRef<BloubBotHandle>()
    mount(
      <BloubBot
        ref={ref}
        state="orbit"
        onStateChange={(s) => onStateChange.push(s)}
      />
    )
    expect(onStateChange).toEqual([])
  })
})
