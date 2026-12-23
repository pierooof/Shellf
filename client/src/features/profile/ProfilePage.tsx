import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { changePasswordSchema, deleteAccountSchema, updateProfileSchema, type User } from '../../../../shared/schemas/auth.ts'
import { Dialog, FormError, TextField, useTitle, useToast } from '../../components/ui.tsx'
import { api } from '../../lib/api.ts'
import { useFormErrors } from '../../lib/forms.ts'
import { forgetSession, meQuery, queryClient, useMe } from '../../lib/queries.ts'

export function ProfilePage() {
  useTitle('Perfil')
  return (
    <div className="max-w-md">
      <h1 className="mb-6">Perfil</h1>
      <NameForm />
      <PasswordForm />
      <DeleteAccount />
    </div>
  )
}

function NameForm() {
  const user = useMe().data!
  const toast = useToast()
  const { errors, validate, fail } = useFormErrors()
  const save = useMutation({
    mutationFn: (input: { name: string }) => api.patch<User>('/me', input),
    onSuccess: (updated) => {
      queryClient.setQueryData(meQuery.queryKey, updated)
      toast('Perfil guardado')
    },
    onError: fail,
  })
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        const input = validate(updateProfileSchema, Object.fromEntries(new FormData(e.currentTarget)))
        if (input) save.mutate(input)
      }}
    >
      <FormError>{errors.form}</FormError>
      <TextField label="Nombre" name="name" autoComplete="name" defaultValue={user.name} error={errors.name} />
      <TextField label="Email" value={user.email} readOnly hint="El email identifica tu cuenta y no se puede cambiar." />
      <button className="btn btn-primary" disabled={save.isPending}>
        Guardar perfil
      </button>
    </form>
  )
}

function PasswordForm() {
  const toast = useToast()
  const { errors, validate, fail } = useFormErrors()
  const save = useMutation({
    mutationFn: ({ input }: { input: object; form: HTMLFormElement }) => api.put('/me/password', input),
    onSuccess: (_data, { form }) => {
      form.reset()
      toast('Contraseña cambiada. Las demás sesiones se han cerrado.')
    },
    onError: fail,
  })
  return (
    <form
      noValidate
      className="border-line mt-10 space-y-4 border-t pt-8"
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget
        const input = validate(changePasswordSchema, Object.fromEntries(new FormData(form)))
        if (input) save.mutate({ input, form })
      }}
    >
      <h2>Cambiar contraseña</h2>
      <FormError>{errors.form}</FormError>
      <TextField
        label="Contraseña actual"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword}
      />
      <TextField
        label="Contraseña nueva"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        error={errors.newPassword}
        hint="Al menos 10 caracteres."
      />
      <button className="btn btn-primary" disabled={save.isPending}>
        Cambiar contraseña
      </button>
    </form>
  )
}

function DeleteAccount() {
  const [open, setOpen] = useState(false)
  return (
    <section className="border-line mt-10 space-y-4 border-t pt-8">
      <h2>Borrar cuenta</h2>
      <p className="text-muted">Se borran tu cuenta y todo lo que has guardado. No se puede deshacer.</p>
      <button type="button" className="btn btn-danger" onClick={() => setOpen(true)}>
        Borrar cuenta
      </button>
      {open && <DeleteAccountDialog onClose={() => setOpen(false)} />}
    </section>
  )
}

function DeleteAccountDialog({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const { errors, validate, fail } = useFormErrors()
  const remove = useMutation({
    mutationFn: (input: object) => api.delete('/me', input),
    onSuccess: () => {
      forgetSession()
      toast('Cuenta borrada')
    },
    onError: fail,
  })
  return (
    <Dialog title="Borrar tu cuenta" onClose={onClose}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          const input = validate(deleteAccountSchema, Object.fromEntries(new FormData(e.currentTarget)))
          if (input) remove.mutate(input)
        }}
      >
        <p className="text-muted">
          Perderás todos tus snippets, bookmarks y colecciones, y los enlaces que hayas compartido dejarán de funcionar.
          Escribe tu contraseña para confirmarlo.
        </p>
        <FormError>{errors.form}</FormError>
        <TextField
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          error={errors.password}
        />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn btn-danger" disabled={remove.isPending}>
            Borrar para siempre
          </button>
        </div>
      </form>
    </Dialog>
  )
}
