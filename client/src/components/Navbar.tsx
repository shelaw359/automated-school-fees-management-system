import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { homePathFor } from '../auth/roles'
import { Logo } from './Logo'
import { LinkButton } from './ui'

const links = [
  { href: '#home', label: 'Home' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
]

export function Navbar() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <a href="#home" onClick={close} aria-label="EduFees home">
          <Logo />
        </a>

        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-700 hover:text-blue-800"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <LinkButton to={homePathFor(user.role)} size="sm">
              Open my portal
            </LinkButton>
          ) : (
            <>
              <LinkButton to="/login/parent" size="sm">
                <span className="hidden sm:inline">Parent Portal Login</span>
                <span className="sm:hidden">Parent login</span>
              </LinkButton>
              <LinkButton to="/login/staff" variant="secondary" size="sm" className="hidden md:inline-flex">
                Staff Login
              </LinkButton>
            </>
          )}
          <button
            type="button"
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-slate-200 bg-white md:hidden">
          <nav aria-label="Mobile" className="mx-auto flex max-w-6xl flex-col px-4 py-2">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={close}
                className="rounded-lg px-2 py-3 text-base font-medium text-slate-800 hover:bg-slate-100"
              >
                {link.label}
              </a>
            ))}
            {!user && (
              <Link
                to="/login/staff"
                onClick={close}
                className="rounded-lg px-2 py-3 text-base font-medium text-blue-800 hover:bg-blue-50"
              >
                Staff Login
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}