import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { flushSync } from 'react-dom'

let running: ViewTransition | undefined

/** El tema nuevo se extiende en círculo desde `origin`; los estilos están en styles.css. */
function spreadFrom(origin: HTMLElement, change: () => void) {
  if (!document.startViewTransition) return change()
  const root = document.documentElement
  const box = origin.getBoundingClientRect()
  root.style.setProperty('--theme-x', `${box.x + box.width / 2}px`)
  root.style.setProperty('--theme-y', `${box.y + box.height / 2}px`)
  root.dataset.themeChanging = ''
  const transition = document.startViewTransition(() => flushSync(change))
  running = transition
  // Durante la animación el navegador entrega los clics a <html>: se devuelven al botón los que caen en él.
  const forward = (e: MouseEvent) => {
    const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom
    if (e.target === root && inside) origin.click()
  }
  root.addEventListener('click', forward)
  void transition.finished.finally(() => {
    root.removeEventListener('click', forward)
    // Un segundo clic interrumpe la animación anterior: solo limpia la última.
    if (running === transition) delete root.dataset.themeChanging
  })
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const next = theme === 'dark' ? 'light' : 'dark'
  function toggle() {
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('theme', next)
    } catch {
      // Sin almacenamiento el tema dura hasta recargar.
    }
    setTheme(next)
  }
  const label = next === 'dark' ? 'Usar tema oscuro' : 'Usar tema claro'
  return (
    <button type="button" className="btn-icon" aria-label={label} title={label} onClick={(e) => spreadFrom(e.currentTarget, toggle)}>
      {next === 'dark' ? <Moon size={18} className="theme-icon" /> : <Sun size={18} className="theme-icon" />}
    </button>
  )
}
