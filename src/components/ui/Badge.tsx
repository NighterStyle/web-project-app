import React from 'react'
import { cn } from '@/lib/utils'

export interface BadgeProps {
  children: React.ReactNode
  variant?: 'emerald' | 'slate' | 'gold' | 'outline'
  className?: string
}

const variantStyles = {
  emerald: 'bg-[#1E8A63]/20 text-[#2EE59D] border border-[#2EE59D]/30',
  slate: 'bg-[#142123]/90 text-[#8FA5A6] border border-[#223638]',
  gold: 'bg-[#F5B942]/10 text-[#F5B942] border border-[#F5B942]/25',
  outline: 'bg-transparent border border-[#223638] text-[#8FA5A6]',
}

export function Badge({
  children,
  variant = 'emerald',
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider',
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  )
}

export default Badge
