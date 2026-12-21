import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useAtom, useAtomValue, useSetAtom } from 'jotai'
import { useI18n } from '../i18n/use-i18n'
import { activeCycleAtom, activeIdAtom, blockAtom, cyclesAtom } from '../state/playground-atoms'

export interface CycleMenuProps {
  onCreate: () => void
  onRemove: (id: string) => void
  onRename: (id: string) => void
}

export function CycleMenu({ onCreate, onRemove, onRename }: CycleMenuProps) {
  const { t, formatCycleName } = useI18n()
  const cycles = useAtomValue(cyclesAtom)
  const current = useAtomValue(activeCycleAtom)
  const [activeId, setActiveId] = useAtom(activeIdAtom)
  const setBlock = useSetAtom(blockAtom)

  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const handleChoose = (id: string) => {
    setActiveId(id)
    setBlock(0)
    setOpen(false)
  }

  const handleCreate = () => {
    setOpen(false)
    onCreate()
  }

  const handleRename = (id: string) => {
    setOpen(false)
    onRename(id)
  }

  const handleRemove = (id: string) => {
    setOpen(false)
    onRemove(id)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const handleOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', handleOutside)
    return () => window.removeEventListener('pointerdown', handleOutside)
  }, [open])

  return (
    <div ref={rootRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        type="button"
        className="flex max-w-56 cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-left text-sm font-medium transition hover:bg-black/5"
        aria-haspopup="true"
        aria-expanded={open}
        title={formatCycleName(current)}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="tronque">{formatCycleName(current)}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="shrink-0 text-[var(--muted)]">
          <path
            d="M2 3.5 5 6.5l3-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div className="absolute bottom-full left-0 z-10 mb-2 w-56 rounded-xl bg-white p-1 shadow-lg ring-1 ring-black/5">
          {cycles.map((c) => (
            <div key={c.id} className="group/row flex items-center gap-1">
              <button
                type="button"
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition hover:bg-black/5"
                title={formatCycleName(c)}
                onClick={() => handleChoose(c.id)}
              >
                <span className="w-3 shrink-0 text-[var(--ink)]">{c.id === activeId ? '✓' : ''}</span>
                <span className="tronque">{formatCycleName(c)}</span>
              </button>
              <button
                type="button"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--muted)] opacity-0 transition group-hover/row:opacity-100 hover:bg-black/5 hover:text-[var(--ink)] focus-visible:opacity-100"
                aria-label={t('cycles.menuRenameAria', { name: formatCycleName(c) })}
                onClick={() => handleRename(c.id)}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <path
                    d="M8.2 1.8 10.2 3.8 4.4 9.6 1.8 10.2 2.4 7.6z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.1"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              {cycles.length > 1 && (
                <button
                  type="button"
                  className="mr-1 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--muted)] opacity-0 transition group-hover/row:opacity-100 hover:bg-black/5 hover:text-[var(--danger)] focus-visible:opacity-100"
                  aria-label={t('cycles.menuRemoveAria', { name: formatCycleName(c) })}
                  onClick={() => handleRemove(c.id)}
                >
                  <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true">
                    <path
                      d="M2.8 3.9h8.4M5.5 3.9V2.7h3v1.2M4.1 3.9l.5 7.4h4.8l.5-7.4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}
            </div>
          ))}

          <div className="my-1 h-px bg-[var(--line)]" />

          <button
            type="button"
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition hover:bg-black/5"
            onClick={handleCreate}
          >
            <span className="w-3 shrink-0 text-[var(--muted)]">+</span>
            {t('cycles.menuNew')}
          </button>
        </div>
      )}
    </div>
  )
}
