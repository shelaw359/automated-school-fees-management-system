import { site } from '../config/site'
import { InstallApp } from './InstallApp'
import { Logo } from './Logo'

const year = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Logo tone="light" />
            <p className="mt-3 text-sm text-slate-400">
              School fee management for {site.schoolName}: clear balances, automatic receipts and
              timely reminders.
            </p>
            <div className="mt-4">
              <InstallApp tone="dark" />
            </div>
          </div>
          <nav aria-label="Footer" className="flex gap-10 text-sm">
            <div className="flex flex-col gap-2">
              <a href="#about" className="hover:text-white">About</a>
              <a href="#features" className="hover:text-white">Features</a>
              <a href="#contact" className="hover:text-white">Contact</a>
            </div>
            <div className="flex flex-col gap-2">
              <a href="/login/parent" className="hover:text-white">Parent Portal Login</a>
              <a href="/login/staff" className="hover:text-white">Staff Login</a>
            </div>
          </nav>
        </div>
        <div className="mt-8 border-t border-slate-700 pt-6 text-sm text-slate-400">
          <p>
            &copy; {year} {site.productName}. All amounts are in Kenyan shillings (KSh).
          </p>
          {site.showDemoNotice && (
            <p className="mt-1">
              This is a demonstration system. All names and figures shown are sample data.
            </p>
          )}
        </div>
      </div>
    </footer>
  )
}