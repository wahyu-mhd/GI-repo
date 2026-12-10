import { Button } from '@/components/ui/button'

export function FormActions({
  submitLabel,
  submittingLabel = 'Saving…',
  cancelLabel = 'Cancel',
  submitting = false,
  disabled = false,
  onCancel,
}: {
  submitLabel: string
  submittingLabel?: string
  cancelLabel?: string
  submitting?: boolean
  disabled?: boolean
  onCancel?: () => void
}) {
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
      {onCancel && <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>{cancelLabel}</Button>}
      <Button type="submit" disabled={disabled || submitting}>
        {submitting ? submittingLabel : submitLabel}
      </Button>
    </div>
  )
}
