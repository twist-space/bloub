import { useRef, type FormEvent, type SyntheticEvent } from 'react'
import { useAtom } from 'jotai'
import { useI18n } from '../i18n/use-i18n'
import { gifDialogOpenAtom } from '../state/playground-atoms'
import { FONDS_GIF, type FondGif } from '../ui/export'
import { useModalDialog } from '../ui/use-modal-dialog'

export interface GifDialogProps {
  fond: FondGif
  onFondChange: (fond: FondGif) => void
  onConfirm: () => void
}

export function GifDialog({ fond, onFondChange, onConfirm }: GifDialogProps) {
  const { t } = useI18n()
  const [open, setOpen] = useAtom(gifDialogOpenAtom)
  const dialogRef = useRef<HTMLDialogElement>(null)
  useModalDialog(open, dialogRef)

  const handleClose = () => {
    setOpen(false)
  }

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault()
    setOpen(false)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onConfirm()
    setOpen(false)
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialogue m-auto w-80 rounded-2xl bg-white p-5 text-[var(--ink)] shadow-xl"
      aria-label={t('export.gifTitle')}
      onClose={handleClose}
      onCancel={handleCancel}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold">{t('export.gifTitle')}</h2>
          <p className="text-xs text-[var(--muted)]">{t('export.gifDetail')}</p>
        </div>

        <fieldset className="flex flex-col gap-1">
          <legend className="sr-only">{t('export.gifBackground')}</legend>
          {FONDS_GIF.map((choix, i) => (
            <label
              key={choix}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition hover:bg-black/5"
            >
              <input
                type="radio"
                name="fond"
                value={choix}
                checked={fond === choix}
                autoFocus={i === 0}
                className="accent-[var(--ink)]"
                onChange={() => onFondChange(choix)}
              />
              <span className="flex flex-col">
                {t(`export.fond_${choix}`)}
                <span className="text-xs text-[var(--muted)]">{t(`export.fond_${choix}_aide`)}</span>
              </span>
            </label>
          ))}
        </fieldset>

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
            {t('export.gifConfirm')}
          </button>
        </div>
      </form>
    </dialog>
  )
}
