import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'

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
    <button type="button" className="btn-icon" aria-label={label} title={label} onClick={toggle}>
      {next === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  )
}
