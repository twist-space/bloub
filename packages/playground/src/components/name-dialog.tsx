import { useEffect, useRef, useState, type FormEvent, type SyntheticEvent } from 'react'
import { useI18n } from '../i18n/use-i18n'
import { useModalDialog } from '../ui/use-modal-dialog'

export interface NameDialogProps {
  title: string
  label: string
  submitLabel: string
  open: boolean
  onOpenChange: (open: boolean) => void
  value: string
  onSubmit: (name: string) => void
}

export function NameDialog({
  title,
  label,
  submitLabel,
  open,
  onOpenChange,
  value,
  onSubmit
}: NameDialogProps) {
  const { t } = useI18n()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fieldRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState('')

  useModalDialog(open, dialogRef)

  useEffect(() => {
    if (!open) return
    setDraft(value)
    const id = requestAnimationFrame(() => fieldRef.current?.select())
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const handleClose = () => {
    onOpenChange(false)
  }

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault()
    onOpenChange(false)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const clean = draft.trim()
    if (!clean) {
      fieldRef.current?.focus()
      return
    }
    onSubmit(clean)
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
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <h2 className="text-sm font-semibold">{title}</h2>

        <label className="flex flex-col gap-1.5 text-xs text-[var(--muted)]">
          {label}
          <input
            ref={fieldRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-9 rounded-lg bg-black/5 px-2.5 text-sm text-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            type="text"
            maxLength={40}
            required
          />
        </label>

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
            {submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}
