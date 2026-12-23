import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { RESOURCE_TYPES } from '../../../../shared/schemas/resource.ts'
import { TYPES } from '../../components/types.tsx'
import { Empty, ErrorState, Loading, useTitle } from '../../components/ui.tsx'
import { useCollections, useResources, useTags } from '../../lib/queries.ts'
import { Shelf } from '../collections/Shelf.tsx'
import { ResourceList, ResourceRow } from '../resources/ResourceRow.tsx'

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

export function Dashboard() {
  useTitle('Inicio')
  const recent = useResources({ limit: '6' })
  const favorites = useResources({ favorite: 'true', limit: '5' })
  const collections = useCollections()
  const tags = useTags().data ?? []

  if (recent.error) return <ErrorState error={recent.error} retry={recent.refetch} />
  if (!recent.data) return <Loading />

  return (
    <div className="space-y-10">
      <div>
        <h1 className="mb-4">{recent.data.total ? 'Tu biblioteca' : 'Empieza tu biblioteca'}</h1>
        <nav aria-label="Crear" className="flex flex-wrap gap-2">
          {RESOURCE_TYPES.map((type) => {
            const { icon: Icon, label, text } = TYPES[type]
            return (
              <Link key={type} to={`/new?type=${type}`} className="btn btn-secondary">
                <Icon size={16} className={text} aria-hidden />
                <span className="sr-only">Crear </span>
                {label}
              </Link>
            )
          })}
        </nav>
      </div>

      {Boolean(collections.data?.length) && (
        <Section title="Colecciones" to="/collections">
          <ul className="grid gap-8 sm:grid-cols-3">
            {collections.data!.slice(0, 3).map((c) => (
              <Shelf key={c.id} collection={c} />
            ))}
          </ul>
        </Section>
      )}

      {recent.data.items.length ? (
        <Section title="Recientes" to="/search">
          <ResourceList label="Recientes">
            {recent.data.items.map((r) => (
              <ResourceRow key={r.id} resource={r} />
            ))}
          </ResourceList>
        </Section>
      ) : (
        <Empty title="Todavía no hay nada guardado">
          Guarda ese comando que siempre buscas o el enlace que tienes abierto desde hace días.
        </Empty>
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
