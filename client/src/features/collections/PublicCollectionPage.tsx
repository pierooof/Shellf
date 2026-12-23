import { ExternalLink } from 'lucide-react'
import { useParams } from 'react-router'
import { LANGUAGES } from '../../../../shared/languages.ts'
import type { PublicItem } from '../../../../shared/schemas/collection.ts'
import { ThemeToggle } from '../../app/theme.tsx'
import { Code, CopyButton, Markdown } from '../../components/Content.tsx'
import { Logo } from '../../components/Logo.tsx'
import { formatDate, TypeLabel, TYPES } from '../../components/types.tsx'
import { Empty, ErrorState, Loading, useTitle } from '../../components/ui.tsx'
import { ApiError } from '../../lib/api.ts'
import { usePublicCollection } from '../../lib/queries.ts'
import { Spines } from './Shelf.tsx'

export function PublicCollectionPage() {
  const { data, error, refetch } = usePublicCollection(useParams().shareId!)
  useTitle(data?.name ?? 'Colección compartida')
  return (
    <>
      <header className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="mx-auto max-w-4xl px-4 pt-6 pb-16 sm:px-6">
        {error instanceof ApiError && error.status === 404 ? (
          <Empty title="Esta colección no está disponible">
            El enlace es incorrecto o su autor ha dejado de compartirla.
          </Empty>
        ) : error ? (
          <ErrorState error={error} retry={refetch} />
        ) : !data ? (
          <Loading />
        ) : (
          <>
            <Spines types={data.items.map((i) => i.type)} />
            <h1 className="mt-5 text-3xl break-words">{data.name}</h1>
            {data.description && <p className="text-muted mt-2 max-w-[70ch] whitespace-pre-line">{data.description}</p>}
            <p className="text-muted mt-2 text-sm">Actualizada el {formatDate(data.updatedAt)}</p>
            <div className="mt-10 space-y-12">
              {data.items.map((item, i) => (
                <Item key={i} item={item} />
              ))}
            </div>
            {!data.items.length && <Empty title="Todavía no hay nada en esta colección" />}
          </>
        )}
      </main>
    </>
  )
}

function Item({ item }: { item: PublicItem }) {
  return (
    <article>
      <div className="relative mb-3 flex flex-wrap items-start justify-between gap-3 pl-4">
        <span aria-hidden className={`absolute inset-y-1 left-0 w-1 rounded-sm ${TYPES[item.type].spine}`} />
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="text-lg break-words">{item.title}</h2>
          {item.description && <p className="text-muted whitespace-pre-line">{item.description}</p>}
          <p className="text-muted mt-1 flex flex-wrap gap-x-4 text-[13px]">
            <TypeLabel type={item.type} />
            {(item.type === 'CODE' || item.type === 'CONFIG') && <span>{LANGUAGES[item.language!]?.label}</span>}
            {item.tags.map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </p>
        </div>
        {item.content !== null && <CopyButton text={item.content} className="btn-secondary" />}
      </div>
      {item.url && (
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-2 pl-4 break-all">
          <ExternalLink size={15} aria-hidden className="shrink-0" />
          {item.url}
        </a>
      )}
      {item.content !== null &&
        (item.type === 'NOTE' && item.language === 'markdown' ? (
          <div className="panel px-5 py-5 sm:px-7">
            <Markdown>{item.content}</Markdown>
          </div>
        ) : (
          <Code label={`Contenido de ${item.title}`} value={item.content} language={item.language!} />
        ))}
    </article>
  )
}
