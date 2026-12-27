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

    const body = svg!.querySelector('path[data-bloub-body]')
    expect(body).not.toBeNull()
    expect(body!.getAttribute('fill')).toBe('#3b93f0')

    const clipPath = svg!.querySelector('clipPath path')
    expect(clipPath?.getAttribute('d')).toBe(body!.getAttribute('d'))

    const eyes = svg!.querySelectorAll('[data-bloub-eyes] path')
    expect(eyes.length).toBe(2)
    expect(svg!.querySelector('mask')).toBeNull()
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
    expect(ref.current!.svg!.querySelector('path[data-bloub-body]')).not.toBeNull()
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
    expect(svg.querySelector('path[data-bloub-body]')?.getAttribute('fill')).toBe('var(--accent-swatch)')
    expect(svg.innerHTML).toContain('color-mix(in srgb, var(--accent-fg), var(--accent-swatch) ')
  })

  it('draws a single body silhouette without a duplicate backing path and separates eyeColor from paper', () => {
    const container = mount(
      <BloubBot
        state="idle"
        shape="goutte"
        color="#13b7a2"
        paper="#fcfcfc"
        eyeColor="#000000"
        size={112}
        frozenAt={1}
      />
    )
    const svg = container.querySelector('svg')!
    const body = svg.querySelector('path[data-bloub-body]')!
    const bodyD = body.getAttribute('d')
    expect(body.getAttribute('fill')).toBe('#13b7a2')

    // Only one painted body path exists outside <defs>; no paper-filled backing path underneath it.
    const paintedBodyPaths = Array.from(svg.querySelectorAll('path')).filter(
      (node) => !node.closest('defs') && node.getAttribute('d') === bodyD
    )
    expect(paintedBodyPaths).toHaveLength(1)

    const eyes = Array.from(svg.querySelectorAll('[data-bloub-eyes] path'))
    expect(eyes).toHaveLength(2)
    for (const eye of eyes) {
      expect(eye.getAttribute('fill')).toBe('#000000')
    }

    // Notify state masks only the circular notch over a full-viewport white rect.
    const notifyHost = document.createElement('div')
    document.body.appendChild(notifyHost)
    const notifyRoot = createRoot(notifyHost)
    try {
      flushSync(() =>
        notifyRoot.render(
          <BloubBot state="notify" shape="cercle" color="#13b7a2" eyeColor="#000000" size={64} frozenAt={0.9} />
        )
      )
      const mask = notifyHost.querySelector('mask')
      expect(mask).not.toBeNull()
      expect(mask!.querySelector('rect')?.getAttribute('fill')).toBe('#fff')
      expect(mask!.querySelector('circle')?.getAttribute('fill')).toBe('#000')
      expect(mask!.querySelector('path')).toBeNull()
    } finally {
      flushSync(() => notifyRoot.unmount())
      notifyHost.remove()
    }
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
      const baselineEyePaths = Array.from(baselineHost.querySelectorAll('[data-bloub-eyes] path')).map(
        (p) => p.getAttribute('transform')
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
      const restoredEyePaths = Array.from(container.querySelectorAll('[data-bloub-eyes] path')).map(
        (p) => p.getAttribute('transform')
      )
      expect(restoredEyePaths).toEqual(baselineEyePaths)
    } finally {
      globalThis.requestAnimationFrame = origRaf
      globalThis.cancelAnimationFrame = origCancel
      ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = prevActEnv
    }
  })
})
