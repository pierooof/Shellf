import { useMutation } from '@tanstack/react-query'
import { Bookmark, Code, House, Library, LogOut, Menu, Plus, Star, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import type { User } from '../../../shared/schemas/auth.ts'
import { Logo } from '../components/Logo.tsx'
import { useToast } from '../components/ui.tsx'
import { api } from '../lib/api.ts'
import { meQuery, queryClient } from '../lib/queries.ts'
import { SearchBox } from './SearchBox.tsx'
import { ThemeToggle } from './theme.tsx'

const LINKS = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/snippets', label: 'Snippets', icon: Code },
  { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { to: '/favorites', label: 'Favoritos', icon: Star },
  { to: '/collections', label: 'Colecciones', icon: Library },
]

function Sidebar({ user }: { user: User }) {
  const toast = useToast()
  const logout = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      // Primero la sesión, que saca de las vistas privadas; después, los datos que dejaron en caché.
      queryClient.setQueryData(meQuery.queryKey, null)
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' })
    },
    onError: (error) => toast(error.message),
  })
  return (
    <div className="flex h-full flex-col p-3">
      <nav aria-label="Principal" className="space-y-0.5">
        {LINKS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex h-9 items-center gap-3 rounded-md px-3 font-medium transition-colors ${
                isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-sunken hover:text-ink'
              }`
            }
          >
            <Icon size={17} aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-line mt-auto flex items-center gap-1 border-t pt-3">
        <Link to="/profile" className="hover:bg-sunken min-w-0 flex-1 rounded-md px-3 py-1.5">
          <span className="block truncate text-sm font-medium">{user.name}</span>
          <span className="text-muted block truncate text-xs">{user.email}</span>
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
      </div>
    </div>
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
        <div className="flex h-14 items-center justify-between px-4">
          <Logo />
          <button type="button" className="btn-icon" aria-label="Cerrar menú" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="min-h-0 flex-1">
          <Sidebar user={user} />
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
    <div className="min-h-dvh md:pl-60">
      <a
        href="#contenido"
        className="bg-accent text-accent-ink fixed top-2 left-2 z-50 -translate-y-20 rounded-md px-3 py-2 focus:translate-y-0"
      >
        Saltar al contenido
      </a>
      <aside className="border-line bg-surface fixed inset-y-0 left-0 hidden w-60 flex-col border-r md:flex">
        <Link to="/" className="flex h-14 items-center px-6">
          <Logo />
        </Link>
        <div className="min-h-0 flex-1">
          <Sidebar user={user} />
        </div>
      </aside>
      {menuOpen && <MobileMenu user={user} onClose={() => setMenuOpen(false)} />}

      <header className="border-line bg-page sticky top-0 z-20 flex h-14 items-center gap-2 border-b px-3 sm:px-6">
        <button type="button" className="btn-icon md:hidden" aria-label="Abrir menú" onClick={() => setMenuOpen(true)}>
          <Menu size={20} />
        </button>
        <SearchBox />
        <Link to="/new" className="btn btn-primary ml-auto" aria-label="Nuevo recurso">
          <Plus size={17} aria-hidden />
          <span className="max-sm:hidden">Nuevo</span>
        </Link>
      </header>
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-7 outline-none sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
