import { Bookmark, Code, FileText, SlidersHorizontal, Terminal, type LucideIcon } from 'lucide-react'
import { SNIPPET_TYPES, type ResourceType } from '../../../shared/schemas/resource.ts'

type Meta = { label: string; plural: string; icon: LucideIcon; text: string; spine: string }

export const TYPES: Record<ResourceType, Meta> = {
  CODE: { label: 'Código', plural: 'Código', icon: Code, text: 'text-code', spine: 'bg-code-cloth text-white' },
  COMMAND: { label: 'Comando', plural: 'Comandos', icon: Terminal, text: 'text-command', spine: 'bg-command-cloth text-white' },
  NOTE: { label: 'Nota', plural: 'Notas', icon: FileText, text: 'text-note', spine: 'bg-note-cloth text-black' },
  CONFIG: { label: 'Configuración', plural: 'Configuraciones', icon: SlidersHorizontal, text: 'text-config', spine: 'bg-config-cloth text-white' },
  BOOKMARK: { label: 'Bookmark', plural: 'Bookmarks', icon: Bookmark, text: 'text-bookmark', spine: 'bg-bookmark-cloth text-black' },
}
export const SNIPPETS = SNIPPET_TYPES.join(',')

export function TypeLabel({ type }: { type: ResourceType }) {
  const { icon: Icon, label, text } = TYPES[type]
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon size={15} className={text} aria-hidden />
      {label}
    </span>
  )
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })
