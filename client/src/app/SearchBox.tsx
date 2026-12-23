import { Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'

const isMac = navigator.userAgent.includes('Mac')

/** Buscador global: escribir lleva a /search, que lee la consulta de la URL. */
export function SearchBox() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const onSearch = pathname === '/search'
  const urlQuery = onSearch ? (params.get('q') ?? '') : ''
  const [text, setText] = useState(urlQuery)
  const input = useRef<HTMLInputElement>(null)
  const timer = useRef(0)

  // La URL manda cuando cambia desde fuera: atrás, un enlace o salir de la búsqueda.
  useEffect(() => {
    clearTimeout(timer.current)
    setText((current) => (current.trim() === urlQuery ? current : urlQuery))
  }, [urlQuery, pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      input.current?.focus()
      input.current?.select()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function go(value: string) {
    clearTimeout(timer.current)
    const next = new URLSearchParams(onSearch ? params : undefined)
    next.delete('page')
    if (value.trim()) next.set('q', value.trim())
    else next.delete('q')
    navigate(`/search?${next}`, { replace: onSearch })
  }

  function change(value: string) {
    setText(value)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => go(value), 250)
  }

  return (
    <form
      role="search"
      className="relative w-full lg:max-w-64"
      onSubmit={(e) => {
        e.preventDefault()
        go(text)
      }}
    >
      <Search size={16} aria-hidden className="text-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
      <input
        ref={input}
        type="search"
        value={text}
        onChange={(e) => change(e.target.value)}
        maxLength={200}
        aria-label="Buscar en todo"
        aria-keyshortcuts="Control+K Meta+K"
        placeholder="Buscar en todo"
        className="input h-9 pl-9 sm:pr-20"
      />
      {!text && (
        <kbd className="text-muted pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-sans text-xs max-sm:hidden lg:max-xl:hidden">
          {isMac ? '⌘ K' : 'Ctrl K'}
        </kbd>
      )}
    </form>
  )
}
