import { useMutation } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useLocation, useViewTransitionState } from 'react-router'
import type { Resource, ResourceSummary } from '../../../../shared/schemas/resource.ts'
import { formatDate, TypeLabel, TYPES } from '../../components/types.tsx'
import { useToast } from '../../components/ui.tsx'
import { LANGUAGES } from '../../../../shared/languages.ts'
import { api } from '../../lib/api.ts'
import { queryClient, resourceQuery } from '../../lib/queries.ts'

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

/** Abre un recurso con su lomo creciendo hasta la portada; se precarga para que ya esté al llegar. */
export function useOpenBook(id: string) {
  const to = `/r/${id}`
  const prefetch = () => void queryClient.prefetchQuery(resourceQuery(id))
  return {
    opening: useViewTransitionState(to),
    link: { to, viewTransition: true, onPointerEnter: prefetch, onFocus: prefetch },
  }
}

/** `actions` sustituye al botón de favorito. */
export function ResourceRow({ resource: r, actions }: { resource: ResourceSummary; actions?: ReactNode }) {
  const { opening, link } = useOpenBook(r.id)
  // En Inicio el lomo que crece es el de la balda: dos elementos no pueden compartir nombre.
  const isCover = useLocation().pathname !== '/' && opening
  const firstLine = r.type !== 'NOTE' && r.preview?.split('\n').find((line) => line.trim())
  return (
    <li className="group relative flex items-start gap-2 py-4 pl-6">
      <span
        aria-hidden
        style={{ viewTransitionName: isCover ? 'cover' : undefined }}
        className={`absolute inset-y-0 left-0 w-2.5 origin-left transition-[scale] duration-200 ease-(--ease) group-focus-within:scale-x-160 group-hover:scale-x-160 ${TYPES[r.type].spine}`}
      />
      <div className="min-w-0 flex-1 transition-[translate] duration-200 ease-(--ease) group-hover:translate-x-2">
        <Link {...link} className="font-stretch-semi-condensed text-xl leading-snug font-bold break-words hover:underline">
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
    <ul aria-label={label} className="border-ink divide-line divide-y border-t-4">
      {children}
    </ul>
  )
}
