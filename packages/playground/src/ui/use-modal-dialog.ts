import { useEffect, type RefObject } from 'react'

export function useModalDialog(open: boolean, ref: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) dialog.showModal()
      return
    }

    if (dialog.open) dialog.close()
  }, [open, ref])

  useEffect(
    () => () => {
      if (ref.current?.open) ref.current.close()
    },
    [ref]
  )
}
