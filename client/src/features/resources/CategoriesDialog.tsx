import { useMutation } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { categorySchema, type Category } from '../../../../shared/schemas/resource.ts'
import { Dialog, FormError } from '../../components/ui.tsx'
import { api } from '../../lib/api.ts'
import { useFormErrors } from '../../lib/forms.ts'
import { useCategories } from '../../lib/queries.ts'

export function CategoriesDialog({ onClose }: { onClose: () => void }) {
  const { data = [] } = useCategories()
  const [name, setName] = useState('')
  const { errors, validate, fail } = useFormErrors()
  const create = useMutation({
    mutationFn: (input: { name: string }) => api.post('/categories', input),
    onSuccess: () => setName(''),
    onError: fail,
  })
  return (
    <Dialog title="Categorías" onClose={onClose}>
      <FormError>{errors.name ?? errors.form}</FormError>
      <form
        className="mt-1 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const input = validate(categorySchema, { name })
          if (input) create.mutate(input)
        }}
      >
        <input
          className="input h-9"
          aria-label="Nombre de la categoría nueva"
          aria-invalid={errors.name || errors.form ? true : undefined}
          placeholder="Categoría nueva"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="btn btn-primary" disabled={create.isPending}>
          Añadir
        </button>
      </form>
      <ul className="divide-line mt-4 divide-y">
        {data.map((category) => (
          <CategoryRow key={category.id} category={category} />
        ))}
      </ul>
    </Dialog>
  )
}

function CategoryRow({ category }: { category: Category }) {
  const [name, setName] = useState(category.name)
  const [confirming, setConfirming] = useState(false)
  const { errors, validate, fail } = useFormErrors()
  const rename = useMutation({
    mutationFn: (input: { name: string }) => api.patch(`/categories/${category.id}`, input),
    onSuccess: () => setName((current) => current.trim()),
    onError: fail,
  })
  const remove = useMutation({ mutationFn: () => api.delete(`/categories/${category.id}`), onError: fail })
  const error = errors.name ?? errors.form
  const uses = category.count === 1 ? '1 enlace' : `${category.count} enlaces`

  return (
    <li className="py-2">
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const input = validate(categorySchema, { name })
          if (input) rename.mutate(input)
        }}
      >
        <input
          className="input h-9"
          aria-label={`Nombre de ${category.name}`}
          aria-invalid={error ? true : undefined}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {name.trim() !== category.name ? (
          <button className="btn btn-secondary" disabled={rename.isPending}>
            Renombrar
          </button>
        ) : confirming ? (
          <button type="button" className="btn btn-danger" disabled={remove.isPending} onClick={() => remove.mutate()}>
            Confirmar borrado
          </button>
        ) : (
          <>
            <span className="text-muted shrink-0 text-sm">{uses}</span>
            <button type="button" className="btn-icon" aria-label={`Eliminar ${category.name}`} onClick={() => setConfirming(true)}>
              <Trash2 size={16} />
            </button>
          </>
        )}
      </form>
      {confirming && category.count > 0 && (
        <p className="text-muted mt-1 text-sm">Los enlaces se conservan y quedan sin categoría.</p>
      )}
      <div role="alert" className="text-danger text-sm">
        {error}
      </div>
    </li>
  )
}
