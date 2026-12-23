import { useMutation } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Resource, ResourceSummary } from '../../../../shared/schemas/resource.ts'
import { formatDate, TypeLabel, TYPES } from '../../components/types.tsx'
import { useToast } from '../../components/ui.tsx'
import { LANGUAGES } from '../../../../shared/languages.ts'
import { api } from '../../lib/api.ts'

export function FavoriteButton({ resource }: { resource: Pick<Resource, 'id' | 'title' | 'isFavorite'> }) {
  const toast = useToast()
  const toggle = useMutation({
    mutationFn: (isFavorite: boolean) => api.patch(`/resources/${resource.id}`, { isFavorite }),
    onError: (error) => toast(error.message),
  })
  // Mientras se guarda se muestra ya el estado pedido.
  const active = toggle.isPending ? toggle.variables : resource.isFavorite
  return (
    <button
      type="button"
      className="btn-icon"
      aria-pressed={active}
      aria-label={`Favorito: ${resource.title}`}
      title={active ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      onClick={() => toggle.mutate(!active)}
    >
      <Star size={18} className={active ? 'fill-note text-note' : ''} />
    </button>
  )
}

export function Tags({ tags }: { tags: string[] }) {
  if (!tags.length) return null
  return (
    <ul aria-label="Etiquetas" className="flex flex-wrap gap-x-3 gap-y-1">
      {tags.map((tag) => (
        <li key={tag}>
          <Link to={`/search?tag=${encodeURIComponent(tag)}`} className="hover:text-accent hover:underline">
            #{tag}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** `actions` sustituye al botón de favorito. */
export function ResourceRow({ resource: r, actions }: { resource: ResourceSummary; actions?: ReactNode }) {
  const firstLine = r.type !== 'NOTE' && r.preview?.split('\n').find((line) => line.trim())
  return (
    <li className="group hover:bg-sunken/60 relative flex items-start gap-2 py-3 pr-2 pl-5 transition-colors sm:pr-3">
      <span
        aria-hidden
        className={`absolute inset-y-2 left-1.5 w-1 rounded-sm transition-[width] group-hover:w-2 ${TYPES[r.type].spine}`}
      />
      <div className="min-w-0 flex-1">
        <Link to={`/r/${r.id}`} className="font-medium break-words hover:underline">
          {r.title}
        </Link>
        {r.description && <p className="text-muted line-clamp-1 break-all">{r.description}</p>}
        {firstLine && <p className="mt-0.5 truncate font-mono text-[13px]">{firstLine}</p>}
        <div className="text-muted mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
          <TypeLabel type={r.type} />
          {(r.type === 'CODE' || r.type === 'CONFIG') && r.language !== 'text' && <span>{LANGUAGES[r.language!]?.label}</span>}
          {r.url && (
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="link max-w-full truncate">
              {new URL(r.url).host}
            </a>
          )}
          {r.category && <span>{r.category.name}</span>}
          <Tags tags={r.tags} />
          <time dateTime={r.updatedAt}>{formatDate(r.updatedAt)}</time>
        </div>
      </div>
      {actions ?? <FavoriteButton resource={r} />}
    </li>
  )
}

export function ResourceList({ children, label }: { children: ReactNode; label: string }) {
  return (
    <ul aria-label={label} className="panel divide-line divide-y overflow-hidden">
      {children}
    </ul>
  )
}
