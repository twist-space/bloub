import { useRef, type FormEvent, type SyntheticEvent } from 'react'
import { useAtom } from 'jotai'
import { useI18n } from '../i18n/use-i18n'
import { cycleDialogOpenAtom } from '../state/playground-atoms'
import {
  FONDS_GIF,
  FORMATS_CYCLE,
  cycleAccepteTransparence,
  videoPossible,
  type FondGif,
  type FormatCycle
} from '../ui/export'
import { useModalDialog } from '../ui/use-modal-dialog'

export interface CycleDialogProps {
  format: FormatCycle
  onFormatChange: (format: FormatCycle) => void
  fond: FondGif
  onFondChange: (fond: FondGif) => void
  avancement: number | null
  erreur: boolean
  onConfirm: () => void
  onAnnuler: () => void
}

export function CycleDialog({
  format,
  onFormatChange,
  fond,
  onFondChange,
  avancement,
  erreur,
  onConfirm,
  onAnnuler
}: CycleDialogProps) {
  const { t } = useI18n()
  const [open, setOpen] = useAtom(cycleDialogOpenAtom)
  const dialogRef = useRef<HTMLDialogElement>(null)
  useModalDialog(open, dialogRef)

  const formats = FORMATS_CYCLE.filter((f) => f !== 'mp4' || videoPossible())
  const resolvedFormat = formats.includes(format) ? format : formats[0]!

  const busy = avancement !== null
  const percent = Math.round((avancement ?? 0) * 100)

  const handleClose = () => {
    if (busy) onAnnuler()
    setOpen(false)
  }

  const handleDialogClose = () => {
    setOpen(false)
  }

  const handleDialogCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault()
    handleClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    onConfirm()
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialogue m-auto w-80 rounded-2xl bg-white p-5 text-[var(--ink)] shadow-xl"
      aria-label={t('timeline.export')}
      onClose={handleDialogClose}
      onCancel={handleDialogCancel}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold">{t('timeline.export')}</h2>
          <p className="text-xs text-[var(--muted)]">{t('export.cycleDetail')}</p>
        </div>

        <fieldset className="flex flex-col gap-1" disabled={busy}>
          <legend className="sr-only">{t('export.cycleFormat')}</legend>
          {formats.map((choix, i) => (
            <label
              key={choix}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition hover:bg-black/5"
            >
              <input
                type="radio"
                name="format"
                value={choix}
                checked={resolvedFormat === choix}
                autoFocus={i === 0}
                className="accent-[var(--ink)]"
                onChange={() => onFormatChange(choix)}
              />
              <span className="flex flex-col">
                {t(`export.cycle_${choix}`)}
                <span className="text-xs text-[var(--muted)]">{t(`export.cycle_${choix}_aide`)}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {cycleAccepteTransparence(resolvedFormat) && (
          <fieldset className="flex flex-col gap-1" disabled={busy}>
            <legend className="sr-only">{t('export.gifBackground')}</legend>
            {FONDS_GIF.map((choix) => (
              <label
                key={choix}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition hover:bg-black/5"
              >
                <input
                  type="radio"
                  name="fondCycle"
                  value={choix}
                  checked={fond === choix}
                  className="accent-[var(--ink)]"
                  onChange={() => onFondChange(choix)}
                />
                {t(`export.fond_${choix}`)}
              </label>
            ))}
          </fieldset>
        )}

        {erreur && !busy && (
          <p className="text-xs text-[var(--danger)]" role="alert">
            {t('export.failed')}
          </p>
        )}

        {busy ? (
          <div className="flex flex-col gap-1.5">
            <div className="h-1.5 overflow-hidden rounded-full bg-black/10">
              <div className="h-full rounded-full bg-[var(--ink)]" style={{ width: `${percent}%` }} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs tabular-nums text-[var(--muted)]">
                {t('export.cycleProgress')} {percent} %
              </p>
              <button
                type="button"
                className="h-7 cursor-pointer rounded-lg px-2 text-xs text-[var(--muted)] transition hover:bg-black/5 hover:text-[var(--ink)]"
                onClick={handleClose}
              >
                {t('dialog.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="h-8 cursor-pointer rounded-lg px-3 text-xs text-[var(--muted)] transition hover:bg-black/5 hover:text-[var(--ink)]"
              onClick={handleClose}
            >
              {t('dialog.cancel')}
            </button>
            <button
              type="submit"
              className="h-8 cursor-pointer rounded-lg bg-[var(--ink)] px-3 text-xs text-[var(--paper)] transition hover:opacity-90 active:scale-95"
            >
              {erreur ? t('export.cycleReessayer') : t('export.gifConfirm')}
            </button>
          </div>
        )}
      </form>
    </dialog>
  )
}
