// @vitest-environment happy-dom
import { act, createRef, type ReactElement } from 'react'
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

  it('accepts custom CSS colors, CSS variables, string sizes, and hides decorative avatars when ariaLabel is empty', () => {
    const container = mount(
      <BloubBot
        state="burst"
        color="var(--accent-swatch)"
        paper="var(--accent-fg)"
        size="100%"
        frozenAt={0.45}
        ariaLabel=""
      />
    )
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('width')).toBe('100%')
    expect(svg.getAttribute('height')).toBe('100%')
    expect(svg.getAttribute('role')).toBeNull()
    expect(svg.getAttribute('aria-label')).toBeNull()
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(svg.querySelector('rect')?.getAttribute('fill')).toBe('var(--accent-swatch)')
    expect(svg.innerHTML).toContain('color-mix(in srgb, var(--accent-fg), var(--accent-swatch) ')
  })

  it('settles cleanly back to the target state and expression when returning to frozenAt after live playback', () => {
    const prevActEnv = (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const rafCallbacks: FrameRequestCallback[] = []
    const origRaf = globalThis.requestAnimationFrame
    const origCancel = globalThis.cancelAnimationFrame
    globalThis.requestAnimationFrame = (cb) => {
      rafCallbacks.push(cb)
      return rafCallbacks.length
    }
    globalThis.cancelAnimationFrame = () => {}

    try {
      const baselineHost = document.createElement('div')
      document.body.appendChild(baselineHost)
      const baselineRoot = createRoot(baselineHost)
      act(() =>
        baselineRoot.render(
          <BloubBot state="idle" shape="fantome" expression="neutre" size={42} frozenAt={1} />
        )
      )
      const baselineMaskPaths = Array.from(baselineHost.querySelectorAll('mask path')).map((p) =>
        p.getAttribute('transform')
      )
      act(() => baselineRoot.unmount())
      baselineHost.remove()

      const container = mount(
        <BloubBot state="idle" shape="fantome" expression="neutre" size={42} frozenAt={1} />
      )

      // Enter live hover state and advance the internal clock past frozenAt.
      act(() =>
        root!.render(
          <BloubBot state="wink" shape="fantome" expression="neutre" size={42} />
        )
      )
      let now = 0
      for (let i = 0; i < 40; i++) {
        now += 50
        const cb = rafCallbacks.pop()
        if (cb) act(() => cb(now))
      }

      // Return to frozen rest state; must match the clean idle/neutre frame instead of staying on wink.
      act(() =>
        root!.render(
          <BloubBot state="idle" shape="fantome" expression="neutre" size={42} frozenAt={1} />
        )
      )
      const restoredMaskPaths = Array.from(container.querySelectorAll('mask path')).map((p) =>
        p.getAttribute('transform')
      )
      expect(restoredMaskPaths).toEqual(baselineMaskPaths)
    } finally {
      globalThis.requestAnimationFrame = origRaf
      globalThis.cancelAnimationFrame = origCancel
      ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = prevActEnv
    }
  })
})
