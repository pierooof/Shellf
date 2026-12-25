import { useMutation } from '@tanstack/react-query'
import { LogOut, Menu, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { DEMO_USER_ID } from '../../../shared/demo.ts'
import type { User } from '../../../shared/schemas/auth.ts'
import { Logo } from '../components/Logo.tsx'
import { useToast } from '../components/ui.tsx'
import { api } from '../lib/api.ts'
import { forgetSession } from '../lib/queries.ts'
import { Demo } from './Demo.tsx'
import { SearchBox } from './SearchBox.tsx'
import { ThemeToggle } from './theme.tsx'

const LINKS = [
  { to: '/', label: 'Inicio' },
  { to: '/snippets', label: 'Snippets' },
  { to: '/bookmarks', label: 'Bookmarks' },
  { to: '/favorites', label: 'Favoritos' },
  { to: '/collections', label: 'Colecciones' },
]

function NavLinks({ className, active }: { className: string; active: string }) {
  return LINKS.map(({ to, label }) => (
    <NavLink key={to} to={to} viewTransition className={({ isActive }) => `${className} ${isActive ? active : 'text-muted hover:text-ink'}`}>
      {label}
    </NavLink>
  ))
}

function Account({ user }: { user: User }) {
  const toast = useToast()
  const logout = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: forgetSession,
    onError: (error) => toast(error.message),
  })
  return (
    <>
      <Link to="/profile" viewTransition title={user.email} className="hover:bg-sunken max-w-36 min-w-0 truncate rounded-md px-3 py-2 font-medium max-lg:flex-1">
        {user.name}
      </Link>
      <ThemeToggle />
      <button
        type="button"
        className="btn-icon"
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        <LogOut size={18} />
      </button>
    </>
  )
}

function MobileMenu({ user, onClose }: { user: User; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current!.showModal(), [])
  return (
    <dialog
      ref={ref}
      aria-label="Menú"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="bg-surface text-ink m-0 h-dvh max-h-none w-72 max-w-[85vw]"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center justify-between px-4">
          <Logo />
          <button type="button" className="btn-icon" aria-label="Cerrar menú" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="min-h-0 flex-1">
          <div className="flex h-full flex-col p-4">
            <nav aria-label="Principal" className="flex flex-col gap-1">
              <NavLinks className="font-stretch-condensed rounded-md px-3 py-2 text-3xl leading-none font-bold" active="bg-ink text-page" />
            </nav>
            <div className="border-ink mt-auto flex items-center gap-1 border-t-4 pt-3">
              <Account user={user} />
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}

export function Layout({ user }: { user: User }) {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-dvh">
      <a
        href="#contenido"
        className="bg-accent text-accent-ink fixed top-2 left-2 z-50 -translate-y-20 rounded-md px-3 py-2 focus:translate-y-0"
      >
        Saltar al contenido
      </a>
      {menuOpen && <MobileMenu user={user} onClose={() => setMenuOpen(false)} />}

      {user.id === DEMO_USER_ID && <Demo />}
      <header className="bg-page sticky top-0 z-20">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:gap-4">
          <button type="button" className="btn-icon -ml-2 lg:hidden" aria-label="Abrir menú" onClick={() => setMenuOpen(true)}>
            <Menu size={20} />
          </button>
          <Link to="/" viewTransition aria-label="Shellf, ir a Inicio" className="max-sm:hidden">
            <Logo />
          </Link>
          <nav aria-label="Principal" className="flex gap-4 max-lg:hidden">
            <NavLinks
              className="py-2 font-medium underline-offset-8 transition-[translate] duration-200 ease-(--ease) hover:-translate-y-0.5"
              active="text-ink underline decoration-4"
            />
          </nav>
          <div className="flex min-w-0 flex-1 justify-end">
            <SearchBox />
          </div>
          <Link to="/new" viewTransition className="btn btn-primary" aria-label="Nuevo recurso">
            <Plus size={17} aria-hidden />
            <span className="max-sm:hidden">Nuevo</span>
          </Link>
          <div className="flex items-center max-lg:hidden">
            <Account user={user} />
          </div>
        </div>
      </header>
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-7xl px-4 pt-8 pb-20 outline-none sm:px-6 sm:pt-12">
        <Outlet />
      </main>
    </div>
  )
}
