import { useMutation } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Globe, Lock, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import type { Collection } from '../../../../shared/schemas/collection.ts'
import { CopyButton } from '../../components/Content.tsx'
import { TypeLabel } from '../../components/types.tsx'
import { ConfirmDialog, Dialog, Empty, ErrorState, Loading, useTitle, useToast } from '../../components/ui.tsx'
import { api } from '../../lib/api.ts'
import { queryClient, useCollection, useResources } from '../../lib/queries.ts'
import { ResourceList, ResourceRow } from '../resources/ResourceRow.tsx'
import { CollectionDialog } from './CollectionForm.tsx'
import { Spines } from './Shelf.tsx'

export function CollectionPage() {
  const { data, error, refetch } = useCollection(useParams().id!)
  useTitle(data?.name ?? 'Colección')
  if (error) return <ErrorState error={error} retry={refetch} />
  if (!data) return <Loading />
  return <Detail collection={data} />
}

function Detail({ collection: c }: { collection: Collection }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'publish' | 'add'>()
  const close = () => setDialog(undefined)
  const isPublic = c.visibility === 'PUBLIC'
  const path = `/collections/${c.id}`
  const onError = (error: Error) => toast(error.message)

  const setVisibility = useMutation({
    mutationFn: (visibility: string) => api.patch(path, { visibility }),
    onSuccess: (_data, visibility) => {
      close()
      toast(visibility === 'PUBLIC' ? 'Colección publicada' : 'La colección vuelve a ser privada')
    },
    onError,
  })
  const remove = useMutation({
    mutationFn: () => api.delete(path),
    onSuccess: () => {
      toast('Colección eliminada')
      navigate('/collections', { replace: true })
    },
    onError,
  })
  const removeItem = useMutation({ mutationFn: (id: string) => api.delete(`${path}/items/${id}`), onError })
  const order = useMutation({
    mutationFn: (items: Collection['items']) => api.put(`${path}/items/order`, { resourceIds: items.map((i) => i.id) }),
    onMutate: (items) => queryClient.setQueryData(['collection', c.id], { ...c, items }),
    onError: (error) => {
      onError(error)
      void queryClient.invalidateQueries({ queryKey: ['collection', c.id] })
    },
  })
  function move(index: number, by: number) {
    const items = [...c.items]
    items.splice(index + by, 0, ...items.splice(index, 1))
    order.mutate(items)
  }

  return (
    <>
      <header className="mb-6">
        <Spines types={c.items.map((i) => i.type)} />
        <h1 className="mt-4 break-words">{c.name}</h1>
        {c.description && <p className="text-muted mt-1 max-w-[70ch] whitespace-pre-line">{c.description}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary" onClick={() => setDialog('add')}>
            <Plus size={16} aria-hidden />
            Añadir recursos
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setDialog('edit')}>
            <Pencil size={15} aria-hidden />
            Editar
          </button>
          {!isPublic && (
            <button type="button" className="btn btn-secondary" onClick={() => setDialog('publish')}>
              <Globe size={16} aria-hidden />
              Publicar
            </button>
          )}
          <button type="button" className="btn-icon" aria-label="Eliminar colección" title="Eliminar colección" onClick={() => setDialog('delete')}>
            <Trash2 size={17} />
          </button>
        </div>
      </header>

      {isPublic ? (
        <ShareLink shareId={c.shareId!} pending={setVisibility.isPending} onUnpublish={() => setVisibility.mutate('PRIVATE')} />
      ) : (
        <p className="text-muted mb-4 flex items-center gap-2 text-sm">
          <Lock size={14} aria-hidden /> Privada: solo tú puedes verla.
        </p>
      )}

      {c.items.length ? (
        <ResourceList label="Elementos de la colección">
          {c.items.map((item, i) => (
            <ResourceRow
              key={item.id}
              resource={item}
              actions={
                <div className="flex shrink-0 max-sm:flex-col">
                  <button type="button" className="btn-icon" aria-label={`Subir ${item.title}`} disabled={i === 0 || order.isPending} onClick={() => move(i, -1)}>
                    <ArrowUp size={17} />
                  </button>
                  <button type="button" className="btn-icon" aria-label={`Bajar ${item.title}`} disabled={i === c.items.length - 1 || order.isPending} onClick={() => move(i, 1)}>
                    <ArrowDown size={17} />
                  </button>
                  <button type="button" className="btn-icon" aria-label={`Quitar ${item.title}`} disabled={removeItem.isPending} onClick={() => removeItem.mutate(item.id)}>
                    <X size={17} />
                  </button>
                </div>
              }
            />
          ))}
        </ResourceList>
      ) : (
        <Empty title="Esta colección está vacía">Añade recursos y ordénalos a tu gusto.</Empty>
      )}

      {dialog === 'add' && <AddDialog collection={c} onClose={close} />}
      {dialog === 'edit' && <CollectionDialog collection={c} onClose={close} onSaved={close} />}
      {dialog === 'publish' && (
        <ConfirmDialog
          title="Publicar colección"
          action="Publicar"
          danger={false}
          pending={setVisibility.isPending}
          onConfirm={() => setVisibility.mutate('PUBLIC')}
          onClose={close}
        >
          <p>Cualquiera que tenga el enlace verá todos sus elementos completos, también los que añadas después.</p>
          <p>Comprueba que no haya contraseñas, claves ni datos internos.</p>
        </ConfirmDialog>
      )}
      {dialog === 'delete' && (
        <ConfirmDialog title="Eliminar colección" action="Eliminar" pending={remove.isPending} onConfirm={() => remove.mutate()} onClose={close}>
          <p>«{c.name}» se borrará para siempre. Sus recursos seguirán en tu biblioteca.</p>
          {isPublic && <p>El enlace público dejará de funcionar.</p>}
        </ConfirmDialog>
      )}
    </>
  )
}

function ShareLink({ shareId, pending, onUnpublish }: { shareId: string; pending: boolean; onUnpublish: () => void }) {
  const url = `${location.origin}/c/${shareId}`
  return (
    <section aria-label="Enlace público" className="bg-accent-soft mb-5 rounded-lg p-4">
      <p className="mb-2 flex items-center gap-2 font-medium">
        <Globe size={16} aria-hidden /> Pública para quien tenga el enlace
      </p>
      <div className="flex flex-wrap gap-2">
        <input className="input h-9 min-w-0 flex-1 basis-60 text-sm" aria-label="Enlace" readOnly value={url} onFocus={(e) => e.target.select()} />
        <CopyButton text={url} label="Copiar enlace" className="btn-secondary" />
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={onUnpublish}>
          Hacer privada
        </button>
      </div>
    </section>
  )
}

function AddDialog({ collection, onClose }: { collection: Collection; onClose: () => void }) {
  const [text, setText] = useState('')
  const toast = useToast()
  const { data, error, refetch } = useResources({ q: useDeferredValue(text.trim()), limit: '20' })
  const added = new Set(collection.items.map((i) => i.id))
  const add = useMutation({
    mutationFn: (resourceId: string) => api.post(`/collections/${collection.id}/items`, { resourceId }),
    onError: (e) => toast(e.message),
  })
  return (
    <Dialog title="Añadir recursos" onClose={onClose}>
      <input
        type="search"
        className="input"
        aria-label="Buscar recursos para añadir"
        placeholder="Buscar en tu biblioteca"
        maxLength={200}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="mt-3 h-80 overflow-y-auto">
        {error ? (
          <ErrorState error={error} retry={refetch} />
        ) : !data ? (
          <Loading />
        ) : data.items.length ? (
          <ul className="divide-line divide-y">
            {data.items.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{r.title}</p>
                  <p className="text-muted text-sm">
                    <TypeLabel type={r.type} />
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  aria-label={added.has(r.id) ? `${r.title} ya está añadido` : `Añadir ${r.title}`}
                  disabled={added.has(r.id) || add.isPending}
                  onClick={() => add.mutate(r.id)}
                >
                  {added.has(r.id) ? 'Añadido' : 'Añadir'}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted py-8 text-center">Nada coincide con la búsqueda.</p>
        )}
      </div>
    </Dialog>
  )
}
