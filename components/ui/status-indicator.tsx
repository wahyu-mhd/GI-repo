import { CheckCircle2, CircleAlert, Loader2, XCircle } from 'lucide-react'

import { cn } from '@/lib/utils'

const styles = {
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-destructive',
  loading: 'text-info',
} as const

const icons = {
  success: CheckCircle2,
  warning: CircleAlert,
  error: XCircle,
  loading: Loader2,
} as const

export function StatusIndicator({
  status,
  children,
  className,
}: {
  status: keyof typeof styles
  children: React.ReactNode
  className?: string
}) {
  const Icon = icons[status]
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-sm', styles[status], className)}>
      <Icon className={cn('size-4', status === 'loading' && 'animate-spin')} aria-hidden="true" />
      <span>{children}</span>
    </span>
  )
}
