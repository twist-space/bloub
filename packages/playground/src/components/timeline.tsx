import { useState } from 'react'
import { useAtom, useAtomValue, useSetAtom } from 'jotai'
import {
  blocksWith,
  makeBlock,
  nextCycleId,
  offsetOf,
  totalDuration,
  uniqueName,
  type Block,
  type Cycle,
  type StateId
} from '@twist-space/react-bloub'
import { useI18n } from '../i18n/use-i18n'
import {
  activeCycleAtom,
  activeIdAtom,
  blockAtom,
  cycleDialogOpenAtom,
  cyclesAtom,
  elapsedAtom,
  playingAtom,
  previewAtom
} from '../state/playground-atoms'
import { MAX_ZOOM, MIN_ZOOM, mmss } from '../ui/timeline'
import { ConfirmDialog } from './confirm-dialog'
import { CycleMenu } from './cycle-menu'
import { NameDialog } from './name-dialog'
import { TimelineTrack } from './timeline-track'
import { ZoomSlider } from './zoom-slider'

function CurrentTime({ blocks, className }: { blocks: Block[]; className?: string }) {
  const block = useAtomValue(blockAtom)
  const elapsed = useAtomValue(elapsedAtom)
  const at = offsetOf(blocks, block) + elapsed
  return <span className={className}>{mmss(at)}</span>
}

export interface TimelineProps {
  onSeek: (seconds: number) => void
}

export function Timeline({ onSeek }: TimelineProps) {
  const { t, formatCycleName } = useI18n()
  const [cycles, setCycles] = useAtom(cyclesAtom)
  const cycle = useAtomValue(activeCycleAtom)
  const [activeId, setActiveId] = useAtom(activeIdAtom)
  const setBlock = useSetAtom(blockAtom)
  const [playing, setPlaying] = useAtom(playingAtom)
  const setPreview = useSetAtom(previewAtom)
  const setCycleDialogOpen = useSetAtom(cycleDialogOpenAtom)

  const [zoom, setZoom] = useState(1)
  const [naming, setNaming] = useState<{ mode: 'create' | 'rename'; id?: string } | null>(null)
  const [nameDraft, setNameDraft] = useState('')
  const [nameOpen, setNameOpen] = useState(false)
  const [removing, setRemoving] = useState<Cycle | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const blocks = cycle.blocks
  const total = totalDuration(blocks)
  const removingDetail = t('dialog.removeDetail', { count: removing?.blocks.length ?? 0 })

  const editCycle = (next: Partial<Cycle>) => {
    setCycles(cycles.map((c) => (c.id === cycle.id ? { ...c, ...next } : c)))
  }

  const selectCycle = (id: string) => {
    setActiveId(id)
    setBlock(0)
  }

  const handleAskCreate = () => {
    setNaming({ mode: 'create' })
    setNameDraft(uniqueName(t('cycles.newName'), cycles))
    setNameOpen(true)
  }

  const handleAskRename = (id: string) => {
    setNaming({ mode: 'rename', id })
    const target = cycles.find((c) => c.id === id)
    setNameDraft(target ? formatCycleName(target) : '')
    setNameOpen(true)
  }

  const handleNamed = (name: string) => {
    const request = naming
    setNaming(null)
    if (!request) return

    if (request.mode === 'create') {
      const created: Cycle = {
        id: nextCycleId(cycles),
        name: uniqueName(name, cycles),
        blocks: [makeBlock('idle')]
      }
      setCycles([...cycles, created])
      selectCycle(created.id)
      return
    }

    const others = cycles.filter((c) => c.id !== request.id)
    const unique = uniqueName(name, others)
    setCycles(cycles.map((c) => (c.id === request.id ? { ...c, name: unique } : c)))
  }

  const handleAskRemove = (id: string) => {
    setRemoving(cycles.find((c) => c.id === id) ?? null)
    setConfirmOpen(true)
  }

  const handleConfirmRemove = () => {
    const target = removing
    setRemoving(null)
    if (!target) return
    const remaining = cycles.filter((c) => c.id !== target.id)
    setCycles(remaining)
    if (target.id === activeId) selectCycle(remaining[0]!.id)
  }

  const handleBlocksChange = (nextBlocks: Block[]) => {
    editCycle({ blocks: nextBlocks })
  }

  const handleAddBlock = (state: StateId) => {
    editCycle({ blocks: blocksWith(blocks, state) })
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 h-[var(--timeline)] px-6 pt-3 pb-5 max-lg:border-t max-lg:border-[var(--line)] max-lg:bg-[var(--paper)] max-lg:px-5 lg:right-[24.5rem] lg:left-[4.5rem]">
      <div className="absolute -top-5 left-1/2 flex -translate-x-1/2 items-center gap-3">
        <CurrentTime blocks={blocks} className="text-sm font-medium tabular-nums max-lg:hidden" />
        <button
          type="button"
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[var(--ink)] text-[var(--paper)] shadow-sm transition hover:scale-105 active:scale-95"
          aria-label={playing ? t('timeline.pause') : t('timeline.play')}
          onClick={() => setPlaying((prev) => !prev)}
        >
          {!playing ? (
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.4086 9.35258C23.5305 10.5065 23.5305 13.4935 21.4086 14.6474L8.59662 21.6145C6.53435 22.736 4 21.2763 4 18.9671L4 5.0329C4 2.72368 6.53435 1.26402 8.59661 2.38548L21.4086 9.35258Z"
              />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <g fill="currentColor">
                <path d="M2 6C2 4.11438 2 3.17157 2.58579 2.58579C3.17157 2 4.11438 2 6 2C7.88562 2 8.82843 2 9.41421 2.58579C10 3.17157 10 4.11438 10 6V18C10 19.8856 10 20.8284 9.41421 21.4142C8.82843 22 7.88562 22 6 22C4.11438 22 3.17157 22 2.58579 21.4142C2 20.8284 2 19.8856 2 18V6Z" />
                <path d="M14 6C14 4.11438 14 3.17157 14.5858 2.58579C15.1716 2 16.1144 2 18 2C19.8856 2 20.8284 2 21.4142 2.58579C22 3.17157 22 4.11438 22 6V18C22 19.8856 22 20.8284 21.4142 21.4142C20.8284 22 19.8856 22 18 22C16.1144 22 15.1716 22 14.5858 21.4142C14 20.8284 14 19.8856 14 18V6Z" />
              </g>
            </svg>
          )}
        </button>
        <span className="text-sm tabular-nums text-[var(--muted)] max-lg:hidden">{mmss(total)}</span>
      </div>

      <div className="flex h-full flex-col gap-2 select-none">
        <div className="flex items-center justify-between gap-1">
          <CycleMenu
            onCreate={handleAskCreate}
            onRename={handleAskRename}
            onRemove={handleAskRemove}
          />

          <button
            type="button"
            className="flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[var(--ink)] pr-3.5 pl-3 text-sm font-medium text-[var(--paper)] shadow-sm transition hover:opacity-90 active:scale-95 max-sm:w-8 max-sm:justify-center max-sm:px-0"
            onClick={() => setCycleDialogOpen(true)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
                <path d="M3 15C3 17.8284 3 19.2426 3.87868 20.1213C4.75736 21 6.17157 21 9 21H15C17.8284 21 19.2426 21 20.1213 20.1213C21 19.2426 21 17.8284 21 15" />
                <path d="M12 3V16M8 11.625L12 16L16 11.625" />
              </g>
            </svg>
            <span className="max-sm:sr-only">{t('timeline.export')}</span>
          </button>
        </div>

        <TimelineTrack
          blocks={blocks}
          zoom={zoom}
          onZoomChange={setZoom}
          onBlocksChange={handleBlocksChange}
          onAdd={handleAddBlock}
          onSeek={onSeek}
        />

        <div className="flex shrink-0 items-center justify-end gap-4 max-sm:gap-2">
          <ZoomSlider zoom={zoom} min={MIN_ZOOM} max={MAX_ZOOM} onZoomChange={setZoom} />

          <p className="text-xs tabular-nums text-[var(--muted)]">
            <CurrentTime blocks={blocks} className="text-[var(--ink)]" /> / {mmss(total)}
          </p>

          <span className="group relative flex">
            <button
              type="button"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-black/5 hover:text-[var(--ink)]"
              aria-label={t('timeline.preview')}
              onClick={() => setPreview(true)}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                <g fill="currentColor">
                  <path d="M9.75 12C9.75 10.7574 10.7574 9.75 12 9.75C13.2426 9.75 14.25 10.7574 14.25 12C14.25 13.2426 13.2426 14.25 12 14.25C10.7574 14.25 9.75 13.2426 9.75 12Z" />
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M2 12C2 13.6394 2.42496 14.1915 3.27489 15.2957C4.97196 17.5004 7.81811 20 12 20C16.1819 20 19.028 17.5004 20.7251 15.2957C21.575 14.1915 22 13.6394 22 12C22 10.3606 21.575 9.80853 20.7251 8.70433C19.028 6.49956 16.1819 4 12 4C7.81811 4 4.97196 6.49956 3.27489 8.70433C2.42496 9.80853 2 10.3606 2 12ZM12 8.25C9.92893 8.25 8.25 9.92893 8.25 12C8.25 14.0711 9.92893 15.75 12 15.75C14.0711 15.75 15.75 14.0711 15.75 12C15.75 9.92893 14.0711 8.25 12 8.25Z"
                  />
                </g>
              </svg>
            </button>
            <span
              className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 rounded-lg bg-[var(--ink)] px-2.5 py-1.5 text-xs whitespace-nowrap text-[var(--paper)] opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
              role="tooltip"
            >
              {t('timeline.preview')}
            </span>
          </span>
        </div>
      </div>

      <NameDialog
        open={nameOpen}
        onOpenChange={setNameOpen}
        value={nameDraft}
        title={naming?.mode === 'rename' ? t('dialog.nameRenameTitle') : t('dialog.nameCreateTitle')}
        label={t('dialog.nameField')}
        submitLabel={naming?.mode === 'rename' ? t('dialog.nameRename') : t('dialog.nameCreate')}
        onSubmit={handleNamed}
      />

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('dialog.removeTitle', { name: removing ? formatCycleName(removing) : '' })}
        detail={removingDetail}
        confirmLabel={t('dialog.removeConfirm')}
        onConfirm={handleConfirmRemove}
      />
    </div>
  )
}
