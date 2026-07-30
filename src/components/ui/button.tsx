import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-accent text-bg shadow-sm shadow-accent/20 hover:bg-accent-dim hover:shadow-md hover:shadow-accent/30 hover:-translate-y-0.5 active:translate-y-0',
        secondary:
          'bg-bg-soft text-ink border border-border hover:bg-bg-card hover:border-border-subtle hover:-translate-y-0.5 active:translate-y-0',
        ghost:
          'bg-transparent text-ink-muted hover:text-ink hover:bg-bg-soft',
        outline:
          'border border-border bg-transparent text-ink hover:border-accent/40 hover:bg-accent-soft hover:text-accent',
        danger:
          'bg-danger/10 text-danger border border-danger/20 hover:bg-danger/20 hover:border-danger/40',
      },
      size: {
        default: 'h-10 px-5',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-11 px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'
