import { Link } from 'react-router'
import { LinkButton } from '../components/ui'

export function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Error 404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-600">That page doesn't exist or has moved.</p>
      <div className="mt-6 flex items-center gap-4">
        <LinkButton to="/">Back to home</LinkButton>
        <Link to="/login/parent" className="text-sm font-medium text-blue-800 hover:underline">
          Parent Portal Login
        </Link>
      </div>
    </div>
  )
}