import { Download, Share } from 'lucide-react'
import { usePwaInstall } from '../lib/usePwaInstall'
import { Button } from './ui'

/** An "Install app" button, or the iPhone instructions. Shows nothing once the app is installed. */
export function InstallApp({ tone = 'default' }: { tone?: 'default' | 'dark' }) {
  const { installed, canInstall, isIos, install } = usePwaInstall()

  if (installed) {
    return null
  }
  if (canInstall) {
    return (
      <Button variant={tone === 'dark' ? 'outlineLight' : 'secondary'} size="sm" onClick={install}>
        <Download size={16} aria-hidden="true" /> Install app
      </Button>
    )
  }
  if (isIos) {
    return (
      <p className={`flex flex-wrap items-center gap-1 text-sm ${tone === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
        To install: tap <Share size={14} aria-hidden="true" /> Share, then Add to Home Screen.
      </p>
    )
  }
  return null
}