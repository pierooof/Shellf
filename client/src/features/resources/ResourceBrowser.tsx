import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { LANGUAGES } from '../../../../shared/languages.ts'
import { SNIPPET_TYPES, type ResourceType, RESOURCE_TYPES, type Sort } from '../../../../shared/schemas/resource.ts'
import { SNIPPETS, TYPES } from '../../components/types.tsx'
import { Empty, ErrorState, Loading } from '../../components/ui.tsx'
import { useCategories, useResources, useTags } from '../../lib/queries.ts'
import { ResourceList, ResourceRow } from './ResourceRow.tsx'

const SORT_LABELS: Record<Sort, string> = {
  relevance: 'Más relevantes',
  updated: 'Modificados hace poco',
  newest: 'Más nuevos',
  oldest: 'Más antiguos',
}
const FILTERS = ['type', 'language', 'tag', 'categoryId', 'sort'] as const
type Filter = (typeof FILTERS)[number]

function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`input h-9 w-auto max-w-44 px-2 text-sm ${value ? 'border-accent text-accent font-medium' : ''}`}
    >
      {children}
    </select>
  )
}

type Props = {
  scope: 'snippets' | 'bookmarks' | 'favorites' | 'search'
  empty: ReactNode
}

/** Lista con filtros. El estado vive en la URL para poder recargar, volver atrás y compartir. */
export function ResourceBrowser({ scope, empty }: Props) {
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
  const q = scope === 'search' ? get('q') : ''

  function set(key: Filter | 'page', value: string) {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  const query: Record<string, string> = {}
  for (const key of [...FILTERS, 'page']) if (get(key)) query[key] = get(key)
  if (q) query.q = q
  if (scope === 'snippets') query.type ??= SNIPPETS
  if (scope === 'bookmarks') query.type = 'BOOKMARK'
  if (scope === 'favorites') query.favorite = 'true'

  const { data, error, refetch, isPlaceholderData } = useResources(query)
  const tags = useTags().data ?? []
  const categories = useCategories().data ?? []
  const filtered = FILTERS.some((key) => key !== 'sort' && get(key)) || Boolean(q)
  const types: readonly ResourceType[] = scope === 'snippets' ? SNIPPET_TYPES : RESOURCE_TYPES
  const pages = data ? Math.ceil(data.total / data.limit) : 0

  function clear() {
    const next = new URLSearchParams()
    if (q) next.set('q', q)
    setParams(next)
  }

  return (
    <>
      <div role="group" aria-label="Filtros" className="mb-4 flex flex-wrap items-center gap-2">
        {scope !== 'bookmarks' && (
          <Select label="Tipo" value={get('type')} onChange={(v) => set('type', v)}>
            <option value="">Todos los tipos</option>
            {types.map((type) => (
              <option key={type} value={type}>
                {TYPES[type].plural}
              </option>
            ))}
          </Select>
        )}
        {scope === 'bookmarks' && (
          <Select label="Categoría" value={get('categoryId')} onChange={(v) => set('categoryId', v)}>
            <option value="">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        )}
        {scope !== 'bookmarks' && (
          <Select label="Lenguaje" value={get('language')} onChange={(v) => set('language', v)}>
            <option value="">Todos los lenguajes</option>
            {Object.entries(LANGUAGES).map(([id, { label }]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        )}
        <Select label="Etiqueta" value={get('tag')} onChange={(v) => set('tag', v)}>
          <option value="">Todas las etiquetas</option>
          {get('tag') && !tags.some((t) => t.name === get('tag')) && <option value={get('tag')}>{get('tag')}</option>}
          {tags.map((t) => (
            <option key={t.name} value={t.name}>
              {t.name} ({t.count})
            </option>
          ))}
        </Select>
        {filtered && (
          <button type="button" className="btn btn-ghost" onClick={clear}>
            Quitar filtros
          </button>
        )}
        <div className="sm:ml-auto">
          <select
            aria-label="Orden"
            value={get('sort') || (q ? 'relevance' : 'updated')}
            onChange={(e) => set('sort', e.target.value)}
            className="input h-9 w-auto px-2 text-sm"
          >
            {(Object.keys(SORT_LABELS) as Sort[])
              .filter((sort) => q || sort !== 'relevance')
              .map((sort) => (
                <option key={sort} value={sort}>
                  {SORT_LABELS[sort]}
                </option>
              ))}
          </select>
        </div>
      </div>

      {error ? (
        <ErrorState error={error} retry={refetch} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <p role="status" className="text-muted mb-2 text-sm">
            {data.total === 1 ? '1 resultado' : `${data.total.toLocaleString('es')} resultados`}
          </p>
          {data.items.length ? (
            <div className={isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}>
              <ResourceList label="Recursos">
                {data.items.map((r) => (
                  <ResourceRow key={r.id} resource={r} />
                ))}
              </ResourceList>
            </div>
          ) : filtered ? (
            <Empty title="Nada coincide con la búsqueda">Prueba con menos términos o quita algún filtro.</Empty>
          ) : data.total ? (
            <Empty title="Esta página ya no tiene resultados">
              <button type="button" className="btn btn-secondary mt-3" onClick={() => set('page', '')}>
                Ir a la primera
              </button>
            </Empty>
          ) : (
            empty
          )}
          {pages > 1 && (
            <nav aria-label="Páginas" className="mt-5 flex items-center justify-center gap-4">
              <button type="button" className="btn btn-secondary" disabled={data.page <= 1} onClick={() => set('page', String(data.page - 1))}>
                Anterior
              </button>
              <span className="text-muted text-sm">
                Página {data.page} de {pages}
              </span>
              <button type="button" className="btn btn-secondary" disabled={data.page >= pages} onClick={() => set('page', String(data.page + 1))}>
                Siguiente
              </button>
            </nav>
          )}
        </>
      )}
    </>
  )
}
