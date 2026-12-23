import { useMutation } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useBlocker, useNavigate, useParams, useSearchParams } from 'react-router'
import { LANGUAGES } from '../../../../shared/languages.ts'
import {
  createResourceSchema,
  DEFAULT_LANGUAGE,
  RESOURCE_TYPES,
  SNIPPET_TYPES,
  type CreateResource,
  type Resource,
  type ResourceType,
} from '../../../../shared/schemas/resource.ts'
import { Code } from '../../components/Content.tsx'
import { TYPES } from '../../components/types.tsx'
import { ErrorState, Field, FormError, Loading, TextField, useTitle, useToast } from '../../components/ui.tsx'
import { api, ApiError } from '../../lib/api.ts'
import { useFormErrors } from '../../lib/forms.ts'
import { useCategories, useResource, useTags } from '../../lib/queries.ts'

export function NewResource() {
  useTitle('Nuevo recurso')
  const type = useSearchParams()[0].get('type') as ResourceType
  return (
    <>
      <h1 className="mb-5">Nuevo recurso</h1>
      <ResourceForm initialType={RESOURCE_TYPES.includes(type) ? type : 'CODE'} />
    </>
  )
}

export function EditResource() {
  useTitle('Editar recurso')
  const { data, error, refetch } = useResource(useParams().id!)
  if (error) return <ErrorState error={error} retry={refetch} />
  if (!data) return <Loading />
  return (
    <>
      <h1 className="mb-5">Editar recurso</h1>
      <ResourceForm resource={data} initialType={data.type} />
    </>
  )
}

/** Avisa antes de perder cambios, tanto al navegar dentro de la app como al cerrar la pestaña. */
function useUnsavedWarning(active: boolean) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      active &&
      currentLocation.pathname !== nextLocation.pathname &&
      !window.confirm('Hay cambios sin guardar. ¿Quieres descartarlos?'),
  )
  useEffect(() => {
    if (blocker.state === 'blocked') blocker.reset()
  }, [blocker])
  useEffect(() => {
    if (!active) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])
}

function ResourceForm({ resource, initialType }: { resource?: Resource; initialType: ResourceType }) {
  const navigate = useNavigate()
  const toast = useToast()
  const categories = useCategories().data ?? []
  const knownTags = useTags().data ?? []
  const { errors, validate, fail } = useFormErrors()
  const [duplicateId, setDuplicateId] = useState<string>()

  const [initial] = useState({
    type: initialType,
    title: resource?.title ?? '',
    description: resource?.description ?? '',
    content: resource?.content ?? '',
    language: resource?.language ?? (initialType === 'BOOKMARK' ? 'text' : DEFAULT_LANGUAGE[initialType]),
    url: resource?.url ?? '',
    categoryId: resource?.category?.id ?? '',
    tags: resource?.tags.join(', ') ?? '',
  })
  const [form, setForm] = useState(initial)
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }))
  const isBookmark = form.type === 'BOOKMARK'

  const save = useMutation({
    mutationFn: ({ isFavorite: _, ...input }: CreateResource) => {
      if (!resource) return api.post<Resource>('/resources', input)
      const { type, ...bookmark } = input
      return api.patch<Resource>(`/resources/${resource.id}`, type === 'BOOKMARK' ? bookmark : input)
    },
    onError: (error) => {
      setDuplicateId(error instanceof ApiError ? error.existingId : undefined)
      fail(error)
    },
  })
  const dirty = JSON.stringify(form) !== JSON.stringify(initial)
  useUnsavedWarning(dirty && !save.isSuccess)

  // Se navega al volver a pintar, cuando el aviso de cambios sin guardar ya está desactivado.
  useEffect(() => {
    if (!save.data) return
    toast(resource ? 'Cambios guardados' : 'Recurso guardado')
    navigate(`/r/${save.data.id}`, { replace: true })
  }, [save.data])

  function changeType(type: ResourceType) {
    // El lenguaje sigue al tipo mientras no se haya elegido otro.
    const untouched = form.type === 'BOOKMARK' || form.language === DEFAULT_LANGUAGE[form.type]
    set({ type, ...(type !== 'BOOKMARK' && untouched && { language: DEFAULT_LANGUAGE[type] }) })
  }

  const types: readonly ResourceType[] = resource ? SNIPPET_TYPES : RESOURCE_TYPES

  return (
    <form
      noValidate
      className="max-w-4xl space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        setDuplicateId(undefined)
        const input = validate(createResourceSchema, {
          ...form,
          categoryId: form.categoryId || null,
          tags: form.tags.split(',').filter((t) => t.trim()),
        })
        if (input) save.mutate(input)
      }}
    >
      <FormError>
        {errors.form && (
          <>
            {errors.form}{' '}
            {duplicateId && (
              <Link to={`/r/${duplicateId}`} className="font-medium underline">
                Ver el enlace guardado
              </Link>
            )}
          </>
        )}
      </FormError>

      {!(resource && isBookmark) && (
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Tipo</legend>
          <div className="flex flex-wrap gap-2">
            {types.map((type) => (
              <TypeOption key={type} type={type} checked={form.type === type} onSelect={() => changeType(type)} />
            ))}
          </div>
        </fieldset>
      )}

      {isBookmark && (
        <TextField
          label="URL"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={form.url}
          onChange={(e) => set({ url: e.target.value })}
          error={errors.url}
        />
      )}
      <TextField label="Título" value={form.title} onChange={(e) => set({ title: e.target.value })} error={errors.title} />
      <Field label="Descripción (opcional)" error={errors.description}>
        {(field) => (
          <textarea
            className="input"
            rows={2}
            {...field}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        )}
      </Field>

      {!isBookmark && (
        <ContentField label={form.type === 'NOTE' ? 'Contenido (Markdown)' : 'Contenido'} error={errors.content}>
          {(describedBy) => (
            <Code
              label="Contenido"
              value={form.content}
              language={form.language}
              onChange={(content) => set({ content })}
              invalid={Boolean(errors.content)}
              describedBy={describedBy}
            />
          )}
        </ContentField>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        {isBookmark ? (
          <Field label="Categoría" error={errors.categoryId} hint="Créalas desde la vista de bookmarks.">
            {(field) => (
              <select className="input" {...field} value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                <option value="">Sin categoría</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        ) : (
          <Field label="Lenguaje" error={errors.language}>
            {(field) => (
              <select className="input" {...field} value={form.language} onChange={(e) => set({ language: e.target.value })}>
                {Object.entries(LANGUAGES).map(([id, { label }]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <Field label="Etiquetas (opcional)" error={errors.tags} hint="Separadas por comas, hasta 10.">
          {(field) => (
            <>
              <input
                className="input"
                {...field}
                list="known-tags"
                autoCapitalize="none"
                value={form.tags}
                onChange={(e) => set({ tags: e.target.value })}
              />
              <TagSuggestions id="known-tags" value={form.tags} known={knownTags.map((t) => t.name)} />
            </>
          )}
        </Field>
      </div>

      {!isBookmark && (
        <p className="text-muted text-sm">
          Shellf no cifra el contenido. Guarda contraseñas y claves en un gestor de secretos.
        </p>
      )}
      <div className="border-line flex gap-2 border-t pt-5">
        <button className="btn btn-primary" disabled={save.isPending}>
          {resource ? 'Guardar cambios' : 'Guardar recurso'}
        </button>
        <Link to={resource ? `/r/${resource.id}` : '/'} className="btn btn-ghost">
          Cancelar
        </Link>
      </div>
    </form>
  )
}

function TypeOption({ type, checked, onSelect }: { type: ResourceType; checked: boolean; onSelect: () => void }) {
  const { icon: Icon, label, text } = TYPES[type]
  return (
    <label className="btn btn-secondary has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 cursor-pointer">
      <input type="radio" name="type" value={type} checked={checked} onChange={onSelect} className="sr-only" />
      <Icon size={16} className={text} aria-hidden />
      {label}
    </label>
  )
}

/** CodeMirror no es un control de formulario: la etiqueta se enlaza con aria-label. */
function ContentField({ label, error, children }: { label: string; error?: string; children: (describedBy: string) => ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      {children(error ? 'content-error content-hint' : 'content-hint')}
      {error && (
        <p id="content-error" className="text-danger mt-1.5 text-sm">
          {error}
        </p>
      )}
      <p id="content-hint" className="text-muted mt-1.5 text-sm">
        Tab añade sangría. Pulsa Esc y después Tab para salir del editor.
      </p>
    </div>
  )
}

/** Completa la última etiqueta de la lista sin perder las anteriores. */
function TagSuggestions({ id, value, known }: { id: string; value: string; known: string[] }) {
  const parts = value.split(',')
  const used = new Set(parts.map((p) => p.trim().toLowerCase()))
  const previous = parts.slice(0, -1).map((p) => p.trim())
  return (
    <datalist id={id}>
      {known
        .filter((name) => !used.has(name))
        .slice(0, 50)
        .map((name) => (
          <option key={name} value={[...previous, name].join(', ')} />
        ))}
    </datalist>
  )
}
