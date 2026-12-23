import { useMutation } from '@tanstack/react-query'
import {
  createCollectionSchema,
  type CollectionSummary,
  type CreateCollection,
} from '../../../../shared/schemas/collection.ts'
import { Dialog, Field, FormError, TextField } from '../../components/ui.tsx'
import { api } from '../../lib/api.ts'
import { useFormErrors } from '../../lib/forms.ts'

export function CollectionDialog({
  collection,
  onSaved,
  onClose,
}: {
  collection?: CollectionSummary
  onSaved: (collection: CollectionSummary) => void
  onClose: () => void
}) {
  const { errors, validate, fail } = useFormErrors()
  const save = useMutation({
    mutationFn: (input: CreateCollection) =>
      collection
        ? api.patch<CollectionSummary>(`/collections/${collection.id}`, input)
        : api.post<CollectionSummary>('/collections', input),
    onSuccess: onSaved,
    onError: fail,
  })
  return (
    <Dialog title={collection ? 'Editar colección' : 'Nueva colección'} onClose={onClose}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          const input = validate(createCollectionSchema, Object.fromEntries(new FormData(e.currentTarget)))
          if (input) save.mutate(input)
        }}
      >
        <FormError>{errors.form}</FormError>
        <TextField label="Nombre" name="name" defaultValue={collection?.name} error={errors.name} />
        <Field label="Descripción (opcional)" error={errors.description}>
          {(field) => (
            <textarea className="input" rows={3} name="description" defaultValue={collection?.description} {...field} />
          )}
        </Field>
        <div className="flex justify-end">
          <button className="btn btn-primary" disabled={save.isPending}>
            {collection ? 'Guardar cambios' : 'Crear colección'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
