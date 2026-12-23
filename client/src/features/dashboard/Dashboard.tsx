import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { RESOURCE_TYPES, type ResourceSummary } from '../../../../shared/schemas/resource.ts'
import { formatDate, TYPES } from '../../components/types.tsx'
import { ErrorState, Loading, useTitle } from '../../components/ui.tsx'
import { useCollections, useResources, useTags } from '../../lib/queries.ts'
import { countLabel, Shelf } from '../collections/Shelf.tsx'
import { ResourceList, ResourceRow, Tags, useOpenBook } from '../resources/ResourceRow.tsx'

function Section({ title, to, children }: { title: string; to: string; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2>{title}</h2>
        <Link to={to} className="link text-sm">
          Ver todo
        </Link>
      </div>
      {children}
    </section>
  )
}

function Book({ resource: r, index, active, onActive }: { resource: ResourceSummary; index: number; active: boolean; onActive: () => void }) {
  const { opening, link } = useOpenBook(r.id)
  const { icon: Icon, spine } = TYPES[r.type]
  return (
    <Link
      {...link}
      data-active={active}
      className={`book ${spine}`}
      style={{ '--i': index, viewTransitionName: opening ? 'cover' : undefined } as CSSProperties}
      onPointerEnter={() => {
        link.onPointerEnter()
        onActive()
      }}
      onFocus={() => {
        link.onFocus()
        onActive()
      }}
    >
      <Icon size={20} aria-hidden className="shrink-0" />
      <span className="book-title">{r.title}</span>
    </Link>
  )
}

/** Lo último que has tocado, en una balda. Debajo se lee de qué va el libro señalado. */
function Bookcase({ books }: { books: ResourceSummary[] }) {
  const [activeId, setActiveId] = useState<string>()
  const r = books.find((b) => b.id === activeId) ?? books[0]!
  const firstLine = r.type !== 'NOTE' && r.preview?.split('\n').find((line) => line.trim())
  return (
    <section aria-label="Recientes">
      <div className="bookcase">
        {books.map((b, i) => (
          <Book key={b.id} resource={b} index={i} active={b.id === r.id} onActive={() => setActiveId(b.id)} />
        ))}
      </div>
      <div className="mt-4 flex items-start justify-between gap-8">
        <div className="min-h-20 min-w-0 max-md:hidden">
          <p className="truncate text-lg font-semibold">{r.description || r.title}</p>
          {firstLine && <p className="truncate font-mono text-sm">{firstLine}</p>}
          <div className="text-muted mt-1 flex flex-wrap gap-x-4 text-sm">
            <Tags tags={r.tags} />
            <time dateTime={r.updatedAt}>{formatDate(r.updatedAt)}</time>
          </div>
        </div>
        <Link to="/search" viewTransition className="link shrink-0">
          Ver todo
        </Link>
      </div>
    </section>
  )
}

export function Dashboard() {
  useTitle('Inicio')
  const recent = useResources({ limit: '14' })
  const favorites = useResources({ favorite: 'true', limit: '5' })
  const collections = useCollections()
  const tags = useTags().data ?? []

  if (recent.error) return <ErrorState error={recent.error} retry={recent.refetch} />
  if (!recent.data) return <Loading />

  return (
    <div className="space-y-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h1 className="text-[clamp(3.25rem,9vw,7.5rem)] leading-[0.85]">{recent.data.total ? 'Tu biblioteca' : 'Empieza tu biblioteca'}</h1>
        {recent.data.total > 0 && <p className="text-muted text-lg">{countLabel(recent.data.total)}</p>}
      </div>

      {recent.data.items.length ? (
        <Bookcase books={recent.data.items} />
      ) : (
        <p className="max-w-lg text-lg">
          Todavía no hay nada guardado. Guarda ese comando que siempre buscas o el enlace que tienes abierto desde hace días.
        </p>
      )}

      <section>
        <h2 className="mb-3">Añadir a la balda</h2>
        <nav aria-label="Crear" className="grid grid-cols-2 gap-1 sm:grid-cols-5">
          {RESOURCE_TYPES.map((type) => {
            const { icon: Icon, label, spine } = TYPES[type]
            return (
              <Link
                key={type}
                to={`/new?type=${type}`}
                viewTransition
                className={`flex h-24 flex-col justify-between rounded-md p-3 text-lg leading-none font-bold transition-[translate] duration-200 ease-(--ease) hover:-translate-y-1.5 active:translate-y-0 max-sm:last:col-span-2 ${spine}`}
              >
                <Icon size={20} aria-hidden />
                <span>
                  <span className="sr-only">Crear </span>
                  {label}
                </span>
              </Link>
            )
          })}
        </nav>
      </section>

      {Boolean(collections.data?.length) && (
        <Section title="Colecciones" to="/collections">
          <ul className="grid gap-10 sm:grid-cols-3">
            {collections.data!.slice(0, 3).map((c) => (
              <Shelf key={c.id} collection={c} />
            ))}
          </ul>
        </Section>
      )}

      {Boolean(favorites.data?.items.length) && (
        <Section title="Favoritos" to="/favorites">
          <ResourceList label="Favoritos">
            {favorites.data!.items.map((r) => (
              <ResourceRow key={r.id} resource={r} />
            ))}
          </ResourceList>
        </Section>
      )}

      {tags.length > 0 && (
        <section>
          <h2 className="mb-3">Etiquetas</h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {tags.slice(0, 30).map((t) => (
              <li key={t.name}>
                <Link to={`/search?tag=${encodeURIComponent(t.name)}`} className="hover:text-accent hover:underline">
                  #{t.name} <span className="text-muted text-sm">{t.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
