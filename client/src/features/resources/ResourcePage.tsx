import { useMutation } from '@tanstack/react-query'
import { ExternalLink, FolderPlus, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { LANGUAGES } from '../../../../shared/languages.ts'
import type { Resource } from '../../../../shared/schemas/resource.ts'
import { Code, CopyButton, Markdown } from '../../components/Content.tsx'
import { formatDate, TypeLabel, TYPES } from '../../components/types.tsx'
import { ConfirmDialog, Dialog, ErrorState, Loading, useTitle, useToast } from '../../components/ui.tsx'
import { api } from '../../lib/api.ts'
import { useCollections, useResource } from '../../lib/queries.ts'
import { FavoriteButton, Tags } from './ResourceRow.tsx'

export function ResourcePage() {
  const { data, error, refetch } = useResource(useParams().id!)
  useTitle(data?.title ?? 'Recurso')
  if (error) return <ErrorState error={error} retry={refetch} />
  if (!data) return <Loading />
  return <Detail resource={data} />
}

function Detail({ resource: r }: { resource: Resource }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [dialog, setDialog] = useState<'delete' | 'collections'>()
  const Icon = TYPES[r.type].icon
  const remove = useMutation({
    mutationFn: () => api.delete(`/resources/${r.id}`),
    onSuccess: () => {
      toast('Recurso eliminado')
      navigate(r.type === 'BOOKMARK' ? '/bookmarks' : '/snippets', { replace: true })
    },
    onError: (error) => toast(error.message),
  })

  return (
    <article>
      <header
        style={{ viewTransitionName: 'cover' }}
        className={`flex min-h-56 flex-col justify-between gap-10 rounded-md p-5 sm:min-h-72 sm:p-8 ${TYPES[r.type].spine}`}
      >
        <Icon size={36} strokeWidth={1.75} aria-hidden />
        <div>
          <h1 className={`break-words ${r.title.length > 60 ? 'text-3xl sm:text-4xl' : 'sm:text-[clamp(3rem,7vw,5.5rem)]'}`}>{r.title}</h1>
          {r.description && <p className="mt-3 text-lg max-w-[70ch] break-words whitespace-pre-line">{r.description}</p>}
        </div>
      </header>

      <div className="my-5 flex flex-wrap items-center gap-2">
        {r.url ? (
          <a href={r.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            <ExternalLink size={16} aria-hidden />
            Abrir enlace
          </a>
        ) : null}
        <CopyButton
          text={r.url ?? r.content!}
          label={r.url ? 'Copiar enlace' : 'Copiar'}
          className={r.url ? 'btn-secondary' : 'btn-primary'}
        />
        <button type="button" className="btn btn-secondary" onClick={() => setDialog('collections')}>
          <FolderPlus size={16} aria-hidden />
          Colecciones
        </button>
        <Link to={`/r/${r.id}/edit`} className="btn btn-secondary">
          <Pencil size={15} aria-hidden />
          Editar
        </Link>
        <FavoriteButton resource={r} />
        <button type="button" className="btn-icon" aria-label="Eliminar" title="Eliminar" onClick={() => setDialog('delete')}>
          <Trash2 size={17} />
        </button>
      </div>

      {r.url && (
        <p className="panel px-4 py-3 break-all">
          <a href={r.url} target="_blank" rel="noopener noreferrer" className="link">
            {r.url}
          </a>
        </p>
      )}
      {r.content !== null &&
        (r.type === 'NOTE' && r.language === 'markdown' ? (
          <div className="panel px-5 py-5 sm:px-7">
            <Markdown>{r.content}</Markdown>
          </div>
        ) : (
          <Code label={`Contenido de ${r.title}`} value={r.content} language={r.language!} />
        ))}

      <dl className="mt-6 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-3 [&_dt]:text-muted">
        <div>
          <dt>Tipo</dt>
          <dd>
            <TypeLabel type={r.type} />
          </dd>
        </div>
        {r.type === 'BOOKMARK' ? (
          <div>
            <dt>Categoría</dt>
            <dd>{r.category?.name ?? 'Sin categoría'}</dd>
          </div>
        ) : (
          <div>
            <dt>Lenguaje</dt>
            <dd>{LANGUAGES[r.language!]?.label}</dd>
          </div>
        )}
        <div>
          <dt>Modificado</dt>
          <dd>{formatDate(r.updatedAt)}</dd>
        </div>
        {r.tags.length > 0 && (
          <div>
            <dt>Etiquetas</dt>
            <dd>
              <Tags tags={r.tags} />
            </dd>
          </div>
        )}
        {r.collections.length > 0 && (
          <div>
            <dt>En colecciones</dt>
            <dd className="flex flex-wrap gap-x-3">
              {r.collections.map((c) => (
                <Link key={c.id} to={`/collections/${c.id}`} className="link">
                  {c.name}
                </Link>
              ))}
            </dd>
          </div>
        )}
      </dl>

      {dialog === 'delete' && (
        <ConfirmDialog
          title="Eliminar recurso"
          action="Eliminar"
          pending={remove.isPending}
          onConfirm={() => remove.mutate()}
          onClose={() => setDialog(undefined)}
        >
          <p>
            «{r.title}» se borrará para siempre
            {r.collections.length > 0 && ' y desaparecerá de las colecciones en las que está'}.
          </p>
        </ConfirmDialog>
      )}
      {dialog === 'collections' && <CollectionsDialog resource={r} onClose={() => setDialog(undefined)} />}
    </article>
  )
}

function CollectionsDialog({ resource, onClose }: { resource: Resource; onClose: () => void }) {
  const { data: collections, error, refetch } = useCollections()
  const toast = useToast()
  const member = new Set(resource.collections.map((c) => c.id))
  const toggle = useMutation({
    mutationFn: ({ id, add }: { id: string; add: boolean }) =>
      add
        ? api.post<void>(`/collections/${id}/items`, { resourceId: resource.id })
        : api.delete(`/collections/${id}/items/${resource.id}`),
    onError: (e) => toast(e.message),
  })
  return (
    <Dialog title="Colecciones" onClose={onClose}>
      {error ? (
        <ErrorState error={error} retry={refetch} />
      ) : !collections ? (
        <Loading />
      ) : collections.length ? (
        <ul className="space-y-1">
          {collections.map((c) => (
            <li key={c.id}>
              <label className="hover:bg-sunken flex cursor-pointer items-center gap-3 rounded-md px-2 py-2">
                <input
                  type="checkbox"
                  className="accent-accent size-4"
                  checked={toggle.isPending && toggle.variables.id === c.id ? toggle.variables.add : member.has(c.id)}
                  disabled={toggle.isPending}
                  onChange={(e) => toggle.mutate({ id: c.id, add: e.target.checked })}
                />
                <span className="min-w-0 truncate">{c.name}</span>
                {c.visibility === 'PUBLIC' && <span className="text-muted ml-auto text-sm">Pública</span>}
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">
          Aún no tienes colecciones.{' '}
          <Link to="/collections" className="link">
            Crear una
          </Link>
        </p>
      )}
    </Dialog>
  )
}
