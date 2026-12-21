import { useRef, type SyntheticEvent } from 'react'
import { useI18n } from '../i18n/use-i18n'
import { useModalDialog } from '../ui/use-modal-dialog'

export interface ConfirmDialogProps {
  title: string
  detail: string
  confirmLabel: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function ConfirmDialog({
  title,
  detail,
  confirmLabel,
  open,
  onOpenChange,
  onConfirm
}: ConfirmDialogProps) {
  const { t } = useI18n()
  const dialogRef = useRef<HTMLDialogElement>(null)
  useModalDialog(open, dialogRef)

  const handleClose = () => {
    onOpenChange(false)
  }

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault()
    onOpenChange(false)
  }

  const handleConfirm = () => {
    onConfirm()
    onOpenChange(false)
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialogue m-auto w-80 rounded-2xl bg-white p-5 text-[var(--ink)] shadow-xl"
      aria-label={title}
      onClose={handleClose}
      onCancel={handleCancel}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold">{title}</h2>
          <p className="text-xs text-[var(--muted)]">{detail}</p>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            className="h-8 cursor-pointer rounded-lg px-3 text-xs text-[var(--muted)] transition hover:bg-black/5 hover:text-[var(--ink)]"
            onClick={handleClose}
          >
            {t('dialog.cancel')}
          </button>
          <button
            type="button"
            className="h-8 cursor-pointer rounded-lg bg-[var(--danger)] px-3 text-xs text-white transition hover:opacity-90 active:scale-95"
            onClick={handleConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
