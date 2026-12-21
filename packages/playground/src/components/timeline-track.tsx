import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent
} from 'react'
import { useAtom, useAtomValue, useStore } from 'jotai'
import {
  BloubBot,
  POSES,
  STEP,
  clampDuration,
  moveBlock,
  offsetOf,
  totalDuration,
  type Block,
  type StateId
} from '@twist-space/react-bloub'
import { useI18n } from '../i18n/use-i18n'
import {
  blockAtom,
  colorAtom,
  elapsedAtom,
  expressionAtom,
  shapeAtom
} from '../state/playground-atoms'
import { BASE_SCALE, clampZoom, ticksFor } from '../ui/timeline'
import { BlockPicker } from './block-picker'

type DragState = { from: number; to: number; startX: number; dx: number; moved: boolean }
type ResizeState = { index: number; startX: number; startDuration: number }

function TimelinePlayhead({
  blocks,
  scale
}: {
  blocks: Block[]
  scale: number
}) {
  const block = useAtomValue(blockAtom)
  const elapsed = useAtomValue(elapsedAtom)
  const at = offsetOf(blocks, block) + elapsed

  return (
    <div
      className="pointer-events-none absolute inset-y-0 left-0 w-0.5 rounded-full bg-[var(--ink)]"
      style={{ transform: `translateX(${at * scale}px)` }}
    >
      <span className="absolute -top-0.5 -left-[5px] h-3 w-3 rounded-full border-2 border-[var(--paper)] bg-[var(--ink)]" />
    </div>
  )
}

function ScrubBubble({
  blocks,
  scale,
  scrolled
}: {
  blocks: Block[]
  scale: number
  scrolled: number
}) {
  const { formatSeconds } = useI18n()
  const block = useAtomValue(blockAtom)
  const elapsed = useAtomValue(elapsedAtom)
  const at = offsetOf(blocks, block) + elapsed

  return (
    <div
      className="pointer-events-none absolute top-0 left-0 z-10"
      style={{ transform: `translate(${at * scale - scrolled}px, -70%)` }}
    >
      <span className="block -translate-x-1/2 rounded-md bg-[var(--ink)] px-2 py-1 text-xs tabular-nums text-[var(--paper)] shadow-sm">
        {formatSeconds(at)}
      </span>
    </div>
  )
}

export interface TimelineTrackProps {
  blocks: Block[]
  zoom: number
  onZoomChange: (zoom: number) => void
  onBlocksChange: (blocks: Block[]) => void
  onSeek: (seconds: number) => void
  onAdd: (state: StateId) => void
}

export function TimelineTrack({
  blocks,
  zoom,
  onZoomChange,
  onBlocksChange,
  onSeek,
  onAdd
}: TimelineTrackProps) {
  const { t, formatSeconds, formatShortSeconds } = useI18n()
  const store = useStore()
  const [block, setBlock] = useAtom(blockAtom)
  const shape = useAtomValue(shapeAtom)
  const color = useAtomValue(colorAtom)
  const expression = useAtomValue(expressionAtom)

  const scale = BASE_SCALE * zoom
  const total = totalDuration(blocks)
  const ticks = ticksFor(total, scale)

  const trackRef = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState({ left: false, right: false })
  const [scrolled, setScrolled] = useState(0)

  const [drag, setDrag] = useState<DragState | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const resizeRef = useRef<ResizeState | null>(null)
  const [scrubbing, setScrubbing] = useState(false)

  const anchorXRef = useRef<number | null>(null)
  const prevScaleRef = useRef(scale)

  const widthOf = (index: number) => blocks[index]!.duration * scale
  const labelOf = (index: number) => t(`states.${blocks[index]!.state}`)

  const handleScroll = () => {
    const el = trackRef.current
    if (!el) return
    setScrolled(el.scrollLeft)
    setOverflow({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    })
  }

  const updateZoom = (next: number, clientX?: number) => {
    anchorXRef.current = clientX ?? null
    onZoomChange(clampZoom(next))
  }

  useLayoutEffect(() => {
    const el = trackRef.current
    const before = prevScaleRef.current
    prevScaleRef.current = scale
    if (!el || before === scale) return

    const box = el.getBoundingClientRect()
    const x = (anchorXRef.current ?? box.left + el.clientWidth / 2) - box.left
    const second = (el.scrollLeft + x) / before
    anchorXRef.current = null
    requestAnimationFrame(() => {
      el.scrollLeft = second * scale - x
      handleScroll()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale])

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    const el = trackRef.current
    if (!el) return

    const unit = event.deltaMode === 1 ? 16 : 1
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault()
      updateZoom(zoom * Math.exp((-event.deltaY * unit) / 180), event.clientX)
      return
    }
    if (el.scrollWidth <= el.clientWidth) return

    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
    if (!delta) return
    event.preventDefault()
    el.scrollLeft += delta * unit
  }

  useEffect(() => {
    handleScroll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const id = requestAnimationFrame(handleScroll)
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, blocks])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    const x = offsetOf(blocks, block) * scale
    if (x < el.scrollLeft || x + widthOf(block) > el.scrollLeft + el.clientWidth) {
      el.scrollTo({ left: Math.max(0, x - 24), behavior: 'smooth' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block])

  const handleRemoveBlock = (index: number) => {
    if (blocks.length < 2) return
    onBlocksChange(blocks.filter((_, i) => i !== index))
    if (index < block) setBlock(block - 1)
    else if (block >= blocks.length - 1) setBlock(blocks.length - 2)
  }

  const updateDuration = (index: number, wanted: number) => {
    const target = blocks[index]
    if (!target) return
    const duration = clampDuration(target.state, wanted)
    if (duration === target.duration) return
    onBlocksChange(blocks.map((old, i) => (i === index ? { ...old, duration } : old)))
  }

  const shiftOf = (i: number) => {
    if (!drag?.moved) return 0
    if (i === drag.from) return drag.dx
    const w = widthOf(drag.from)
    if (drag.to > drag.from && i > drag.from && i <= drag.to) return -w
    if (drag.to < drag.from && i >= drag.to && i < drag.from) return w
    return 0
  }

  const isLifted = (i: number) => Boolean(drag?.moved) && i === drag?.from

  const indexAt = (seconds: number) => {
    let acc = 0
    for (let i = 0; i < blocks.length; i++) {
      acc += blocks[i]!.duration
      if (seconds < acc) return i
    }
    return blocks.length - 1
  }

  const pointerSeconds = (event: ReactPointerEvent | PointerEvent) => {
    const box = trackRef.current?.getBoundingClientRect()
    if (!box) return 0
    return (event.clientX - box.left + (trackRef.current?.scrollLeft ?? 0)) / scale
  }

  const handleBlockDown = (index: number, event: ReactPointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    const next: DragState = { from: index, to: index, startX: event.clientX, dx: 0, moved: false }
    dragRef.current = next
    setDrag(next)
  }

  const handleBlockMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = dragRef.current
    if (!current) return
    if (!current.moved && Math.abs(event.clientX - current.startX) <= 4) return

    const next: DragState = {
      ...current,
      moved: true,
      dx: event.clientX - current.startX,
      to: Math.max(0, indexAt(pointerSeconds(event)))
    }
    dragRef.current = next
    setDrag(next)
  }

  const handleBlockUp = (index: number) => {
    const current = dragRef.current
    dragRef.current = null
    setDrag(null)
    if (!current) return

    if (!current.moved) {
      setBlock(index)
      return
    }
    if (current.to === current.from) return

    const nextBlock = block === current.from ? current.to : block
    onBlocksChange(moveBlock(blocks, current.from, current.to))
    setBlock(nextBlock)
  }

  const handleBlockCancel = () => {
    dragRef.current = null
    setDrag(null)
  }

  const handleResizeDown = (index: number, event: ReactPointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    resizeRef.current = { index, startX: event.clientX, startDuration: blocks[index]!.duration }
  }

  const handleResizeMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = resizeRef.current
    if (!current) return
    updateDuration(current.index, current.startDuration + (event.clientX - current.startX) / scale)
  }

  const handleResizeEnd = () => {
    resizeRef.current = null
  }

  const handleResizeKeyDown = (index: number, event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      updateDuration(index, blocks[index]!.duration - STEP)
      return
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      updateDuration(index, blocks[index]!.duration + STEP)
    }
  }

  const handleCardKeyDown = (index: number, event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setBlock(index)
      return
    }

    const dir = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    if (!dir) return
    event.preventDefault()

    if (!event.altKey) {
      const currentAt = offsetOf(blocks, block) + store.get(elapsedAtom)
      onSeek(Math.max(0, Math.min(total - 0.001, currentAt + dir * STEP)))
      return
    }

    const target = index + dir
    if (target < 0 || target >= blocks.length) return
    onBlocksChange(moveBlock(blocks, index, target))
    setBlock(target)
    requestAnimationFrame(() => {
      const list = trackRef.current?.querySelectorAll<HTMLButtonElement>('[data-carte]')
      list?.[target]?.focus()
    })
  }

  const scrubTo = (event: ReactPointerEvent | PointerEvent) => {
    onSeek(Math.max(0, Math.min(total - 0.001, pointerSeconds(event))))
  }

  const handleRulerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setScrubbing(true)
    scrubTo(event)
  }

  const handleRulerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (scrubbing) scrubTo(event)
  }

  const handleRulerEnd = () => {
    setScrubbing(false)
  }

  return (
    <div className="relative flex-1">
      <div
        ref={trackRef}
        className="h-full overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
        onScroll={handleScroll}
        onWheel={handleWheel}
      >
        <div className="relative flex h-full flex-col" style={{ width: `${total * scale + 76}px` }}>
          <div
            className="relative h-7 shrink-0 cursor-ew-resize pt-1 select-none"
            onPointerDown={handleRulerDown}
            onPointerMove={handleRulerMove}
            onPointerUp={handleRulerEnd}
            onPointerCancel={handleRulerEnd}
          >
            {ticks.map((tick) => (
              <span
                key={tick.t}
                className="absolute bottom-1.5 flex items-end gap-1"
                style={{ transform: `translateX(${tick.t * scale}px)` }}
              >
                <span className={`block w-px bg-[var(--line)] ${tick.major ? 'h-3' : 'h-1.5'}`} />
                {tick.major && (
                  <span className="-mb-0.5 text-xs leading-none text-[var(--muted)]">
                    {formatShortSeconds(tick.t, Number.isInteger(tick.t) ? 0 : 1)}
                  </span>
                )}
              </span>
            ))}
          </div>

          <ul className="flex flex-1 items-stretch">
            {blocks.map((b, i) => (
              <li
                key={`${i}-${b.state}`}
                className={`group relative shrink-0 pr-1 ${
                  isLifted(i) ? 'z-20' : 'transition-transform duration-150 ease-out'
                }`}
                style={{
                  width: `${b.duration * scale}px`,
                  transform: shiftOf(i) ? `translateX(${shiftOf(i)}px)` : undefined
                }}
              >
                <button
                  type="button"
                  className={`flex h-full w-full cursor-grab flex-col justify-between overflow-hidden rounded-lg px-1.5 py-1 text-left transition select-none active:cursor-grabbing ${
                    i === block
                      ? 'bg-white ring-2 ring-[var(--ink)] ring-inset'
                      : 'bg-black/[0.045] hover:bg-black/[0.08]'
                  } ${isLifted(i) ? 'scale-[1.02] opacity-75 shadow-lg' : ''}`}
                  aria-label={t('timeline.blockAria', {
                    state: labelOf(i),
                    duration: formatSeconds(b.duration)
                  })}
                  aria-current={i === block ? 'true' : undefined}
                  onPointerDown={(e) => handleBlockDown(i, e)}
                  onPointerMove={handleBlockMove}
                  onPointerUp={() => handleBlockUp(i)}
                  onPointerCancel={handleBlockCancel}
                  data-carte
                  aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight ArrowLeft ArrowRight"
                  onKeyDown={(e) => handleCardKeyDown(i, e)}
                >
                  <span className="flex min-w-0 flex-1 items-center justify-center">
                    {widthOf(i) > 44 && (
                      <BloubBot
                        className="shrink-0"
                        state={b.state}
                        size={Math.min(56, Math.max(30, widthOf(i) * 0.5))}
                        shape={shape}
                        color={color}
                        expression={expression}
                        paper={i === block ? '#ffffff' : '#f2f2f2'}
                        frozenAt={POSES[b.state]}
                      />
                    )}
                  </span>
                  {widthOf(i) > 50 && (
                    <span
                      className={`tronque text-center text-xs leading-none font-semibold tabular-nums ${
                        i === block ? 'text-[var(--ink)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      {formatSeconds(b.duration)}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="absolute inset-y-2 right-0.5 w-1 cursor-ew-resize rounded-full bg-[var(--muted)] opacity-0 transition group-hover:opacity-60 hover:opacity-100! focus-visible:opacity-100"
                  aria-label={t('timeline.blockDurationAria', {
                    state: labelOf(i),
                    duration: formatSeconds(b.duration)
                  })}
                  onPointerDown={(e) => handleResizeDown(i, e)}
                  onPointerMove={handleResizeMove}
                  onPointerUp={handleResizeEnd}
                  onPointerCancel={handleResizeEnd}
                  onKeyDown={(e) => handleResizeKeyDown(i, e)}
                />
                {blocks.length > 1 && (
                  <button
                    type="button"
                    className="absolute top-1 right-2 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black/10 text-[var(--ink)] opacity-0 transition group-hover:opacity-100 hover:bg-black/20 focus-visible:opacity-100"
                    aria-label={t('timeline.blockRemoveAria', { state: labelOf(i) })}
                    onClick={() => handleRemoveBlock(i)}
                  >
                    <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
                      <path
                        d="M2.6 2.6 7.4 7.4M7.4 2.6 2.6 7.4"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                )}
              </li>
            ))}

            <li className="w-[72px] shrink-0 pl-1">
              <BlockPicker onPick={onAdd} />
            </li>
          </ul>

          <TimelinePlayhead blocks={blocks} scale={scale} />
        </div>
      </div>

      {scrubbing && <ScrubBubble blocks={blocks} scale={scale} scrolled={scrolled} />}

      {overflow.left && (
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[var(--paper)] to-transparent" />
      )}
      {overflow.right && (
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[var(--paper)] to-transparent" />
      )}
    </div>
  )
}
