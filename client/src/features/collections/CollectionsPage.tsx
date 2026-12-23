import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Empty, ErrorState, Loading, useTitle } from '../../components/ui.tsx'
import { useCollections } from '../../lib/queries.ts'
import { CollectionDialog } from './CollectionForm.tsx'
import { Shelf } from './Shelf.tsx'

export function CollectionsPage() {
  useTitle('Colecciones')
  const navigate = useNavigate()
  const { data, error, refetch } = useCollections()
  const [creating, setCreating] = useState(false)
  const create = (
    <button type="button" className="btn btn-secondary" onClick={() => setCreating(true)}>
      Nueva colección
    </button>
  )
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1>Colecciones</h1>
        {Boolean(data?.length) && create}
      </div>
      {error ? (
        <ErrorState error={error} retry={refetch} />
      ) : !data ? (
        <Loading />
      ) : data.length ? (
        <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((c) => (
            <Shelf key={c.id} collection={c} />
          ))}
        </ul>
      ) : (
        <Empty title="Reúne recursos en una colección">
          <p>Agrupa lo que usas para un proyecto o un tema, ordénalo y compártelo si quieres.</p>
          <div className="mt-4">{create}</div>
        </Empty>
      )}
      {creating && <CollectionDialog onClose={() => setCreating(false)} onSaved={(c) => navigate(`/collections/${c.id}`)} />}
    </>
  )
}
