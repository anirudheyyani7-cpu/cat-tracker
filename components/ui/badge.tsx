import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import type { TopicStatus } from '@/types'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-secondary text-secondary-foreground',
        not_started: 'bg-muted text-muted-foreground',
        learning: 'bg-blue-500/20 text-blue-400',
        practicing: 'bg-yellow-500/20 text-yellow-400',
        revision: 'bg-orange-500/20 text-orange-400',
        confident: 'bg-emerald-500/20 text-emerald-400',
        destructive: 'bg-destructive/20 text-destructive',
        success: 'bg-success/20 text-success',
        warning: 'bg-warning/20 text-warning',
        outline: 'border border-border text-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

/** Status pill badge. Used for topic status, percentile indicators, etc. */
function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

/** Map a TopicStatus to its badge variant and label. */
export function topicStatusBadgeProps(status: TopicStatus): {
  variant: BadgeProps['variant']
  label: string
} {
  const map: Record<TopicStatus, { variant: BadgeProps['variant']; label: string }> = {
    not_started: { variant: 'not_started', label: 'Not Started' },
    learning: { variant: 'learning', label: 'Learning' },
    practicing: { variant: 'practicing', label: 'Practicing' },
    revision: { variant: 'revision', label: 'Revision' },
    confident: { variant: 'confident', label: 'Confident' },
  }
  return map[status]
}

export { Badge, badgeVariants }
