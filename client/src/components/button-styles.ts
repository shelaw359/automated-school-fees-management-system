export type ButtonVariant = 'primary' | 'secondary' | 'light' | 'outlineLight' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-blue-800 text-white hover:bg-blue-900 focus-visible:outline-blue-800',
  secondary:
    'border border-blue-800 bg-white text-blue-800 hover:bg-blue-50 focus-visible:outline-blue-800',
  light: 'bg-white text-blue-900 hover:bg-blue-50 focus-visible:outline-white',
  outlineLight: 'border border-blue-200 text-white hover:bg-white/10 focus-visible:outline-white',
  ghost: 'text-slate-700 hover:bg-slate-100 focus-visible:outline-blue-800',
  danger: 'bg-red-700 text-white hover:bg-red-800 focus-visible:outline-red-700',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-3 text-base',
}

export function buttonClasses(variant: ButtonVariant, size: ButtonSize, extra?: string): string {
  return [base, variants[variant], sizes[size], extra].filter(Boolean).join(' ')
}