import { useRef, useState, type CSSProperties, type ToggleEvent } from 'react'
import { useAtomValue } from 'jotai'
import { POSES, SEQUENCE, STATE_BY_ID, type StateId } from '@twist-space/react-bloub'
import { useI18n } from '../i18n/use-i18n'
import { colorAtom, expressionAtom, shapeAtom } from '../state/playground-atoms'
import { BotTile } from './bot-tile'

const PICKER_WIDTH = 288
const PALETTE = SEQUENCE.map((id) => STATE_BY_ID.get(id)!)

export function BlockPicker({ onPick }: { onPick: (state: StateId) => void }) {
  const { t } = useI18n()
  const shape = useAtomValue(shapeAtom)
  const color = useAtomValue(colorAtom)
  const expression = useAtomValue(expressionAtom)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<CSSProperties>({})
  const [open, setOpen] = useState(false)

  const handleToggleClick = () => {
    const button = triggerRef.current
    const panel = panelRef.current
    if (!button || !panel) return

    if (panel.matches(':popover-open')) {
      panel.hidePopover()
      return
    }

    const rect = button.getBoundingClientRect()
    setPosition({
      position: 'fixed',
      top: 'auto',
      right: 'auto',
      left: `${Math.max(8, Math.min(rect.right - PICKER_WIDTH, window.innerWidth - PICKER_WIDTH - 8))}px`,
      bottom: `${window.innerHeight - rect.top + 8}px`
    })
    panel.showPopover()
  }

  const handlePick = (state: StateId) => {
    onPick(state)
    panelRef.current?.hidePopover()
  }

  const handlePopoverToggle = (event: ToggleEvent<HTMLDivElement>) => {
    setOpen(event.newState === 'open')
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="flex h-full w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-[var(--line)] text-lg leading-none text-[var(--muted)] transition hover:border-[var(--muted)] hover:text-[var(--ink)]"
        aria-label={t('timeline.addAnimation')}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={handleToggleClick}
      >
        +
      </button>

      <div
        ref={panelRef}
        popover=""
        onToggle={handlePopoverToggle}
        className="m-0 w-72 rounded-xl bg-white p-2 shadow-lg ring-1 ring-black/5"
        style={position}
      >
        <div className="grid grid-cols-4 gap-1.5">
          {PALETTE.map((stateDef) => (
            <BotTile
              key={stateDef.id}
              label={t(`states.${stateDef.id}`)}
              selected={false}
              state={stateDef.id}
              shape={shape}
              color={color}
              expression={expression}
              frozenAt={POSES[stateDef.id]}
              onClick={() => handlePick(stateDef.id)}
            />
          ))}
        </div>
      </div>
    </>
  )
}
