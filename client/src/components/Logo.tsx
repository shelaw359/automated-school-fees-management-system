import { site } from '../config/site'

type LogoProps = {
  /** Use "light" on a dark blue background. */
  tone?: 'dark' | 'light'
  className?: string
}

export function Logo({ tone = 'dark', className }: LogoProps) {
  const light = tone === 'light'
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ''}`}>
      <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill={light ? '#FFFFFF' : '#1E40AF'} />
        <path
          d="M9 14 C13 12.5 17 13 20 15 V29.5 C17 27.7 13 27.3 9 28.5 Z"
          fill={light ? '#1E40AF' : '#FFFFFF'}
        />
        <path
          d="M31 14 C27 12.5 23 13 20 15 V29.5 C23 27.7 27 27.3 31 28.5 Z"
          fill={light ? '#93C5FD' : '#DBEAFE'}
        />
        <circle
          cx="29"
          cy="11"
          r="5"
          fill="#14B8A6"
          stroke={light ? '#FFFFFF' : '#1E40AF'}
          strokeWidth="2"
        />
      </svg>
      <span className={`text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-blue-900'}`}>
        {site.productName.slice(0, 3)}
        <span className={light ? 'text-teal-300' : 'text-teal-700'}>{site.productName.slice(3)}</span>
      </span>
    </span>
  )
}