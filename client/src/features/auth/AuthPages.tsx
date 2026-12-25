import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type LoginInput,
  type RegisterInput,
  type User,
} from '../../../../shared/schemas/auth.ts'
import { ThemeToggle } from '../../app/theme.tsx'
import { FormError, TextField, useTitle } from '../../components/ui.tsx'
import { Letters } from '../collections/Shelf.tsx'
import { api } from '../../lib/api.ts'
import { useFormErrors } from '../../lib/forms.ts'
import { meQuery, queryClient, useDemoStatus } from '../../lib/queries.ts'

function AuthLayout({ title, children, footer }: { title: string; children: ReactNode; footer?: ReactNode }) {
  useTitle(title)
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[1.35fr_1fr] lg:grid-rows-1">
      <div className="bg-sunken flex items-end px-4 pt-5 lg:px-10 lg:pt-10 lg:pb-[12vh]">
        <Letters text="SHELLF" className="h-32 w-full sm:h-48 lg:h-full" />
      </div>
      <div className="flex flex-col">
        <header className="flex h-16 items-center justify-end px-4 sm:px-6">
          <span className="sr-only">Shellf</span>
          <ThemeToggle />
        </header>
        <main className="mx-auto w-full max-w-sm flex-1 px-4 pt-6 pb-12 lg:pt-[12vh]">
          <h1 className="mb-6">{title}</h1>
          {children}
          {footer && <p className="text-muted mt-6">{footer}</p>}
        </main>
      </div>
    </div>
  )
}

const values = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault()
  return Object.fromEntries(new FormData(event.currentTarget))
}

const enter = (user: User) => queryClient.setQueryData(meQuery.queryKey, user)

export function Login() {
  const { errors, validate, fail } = useFormErrors()
  const { state } = useLocation()
  const login = useMutation({
    mutationFn: (input: LoginInput) => api.post<User>('/auth/login', input),
    onSuccess: enter,
    onError: fail,
  })
  const demo = useMutation({ mutationFn: () => api.post<User>('/auth/demo'), onSuccess: enter, onError: fail })
  const demoEnabled = useDemoStatus().data?.enabled
  return (
    <AuthLayout
      title="Entra en tu biblioteca"
      footer={
        <>
          ¿Aún no tienes cuenta?{' '}
          <Link to="/register" state={state} className="link">
            Crear cuenta
          </Link>
        </>
      }
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          const input = validate(loginSchema, values(e))
          if (input) login.mutate(input)
        }}
      >
        <FormError>{errors.form}</FormError>
        <TextField label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
        <TextField label="Contraseña" name="password" type="password" autoComplete="current-password" error={errors.password} />
        <button className="btn btn-primary h-10 w-full" disabled={login.isPending}>
          Entrar
        </button>
        {demoEnabled && (
          <button type="button" className="btn btn-secondary h-10 w-full" disabled={demo.isPending} onClick={() => demo.mutate()}>
            Ver demo
          </button>
        )}
        <p>
          <Link to="/forgot-password" className="link">
            He olvidado mi contraseña
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}

export function Register() {
  const { errors, validate, fail } = useFormErrors()
  const { state } = useLocation()
  const register = useMutation({
    mutationFn: (input: RegisterInput) => api.post<User>('/auth/register', input),
    onSuccess: enter,
    onError: fail,
  })
  return (
    <AuthLayout
      title="Crea tu biblioteca"
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" state={state} className="link">
            Entrar
          </Link>
        </>
      }
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          const input = validate(registerSchema, values(e))
          if (input) register.mutate(input)
        }}
      >
        <FormError>{errors.form}</FormError>
        <TextField label="Nombre" name="name" autoComplete="name" error={errors.name} />
        <TextField label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
        <TextField
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="new-password"
          error={errors.password}
          hint="Al menos 10 caracteres."
        />
        <button className="btn btn-primary h-10 w-full" disabled={register.isPending}>
          Crear cuenta
        </button>
      </form>
    </AuthLayout>
  )
}

export function ForgotPassword() {
  const { errors, validate, fail } = useFormErrors()
  const request = useMutation({
    mutationFn: (input: { email: string }) => api.post('/auth/forgot-password', input),
    onError: fail,
  })
  return (
    <AuthLayout
      title="Recupera tu contraseña"
      footer={
        <Link to="/login" className="link">
          Volver a entrar
        </Link>
      }
    >
      {request.isSuccess ? (
        <p role="status">
          Si existe una cuenta con ese email, recibirás un enlace para elegir otra contraseña. Caduca en 30 minutos.
        </p>
      ) : (
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            const input = validate(forgotPasswordSchema, values(e))
            if (input) request.mutate(input)
          }}
        >
          <FormError>{errors.form}</FormError>
          <TextField label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
          <button className="btn btn-primary h-10 w-full" disabled={request.isPending}>
            Enviar enlace
          </button>
        </form>
      )}
    </AuthLayout>
  )
}

export function ResetPassword() {
  const { errors, validate, fail } = useFormErrors()
  const [token] = useState(() => location.hash.slice(1))
  const reset = useMutation({
    mutationFn: (input: { token: string; password: string }) => api.post('/auth/reset-password', input),
    onSuccess: () => enterAsGuest(),
    onError: fail,
  })
  const requestAnother = (
    <Link to="/forgot-password" className="link">
      Pedir otro enlace
    </Link>
  )
  return (
    <AuthLayout title="Elige otra contraseña" footer={reset.isSuccess ? undefined : requestAnother}>
      {reset.isSuccess ? (
        <div role="status" className="space-y-4">
          <p>Contraseña cambiada. Hemos cerrado todas tus sesiones.</p>
          <Link to="/login" className="btn btn-primary h-10 w-full">
            Entrar
          </Link>
        </div>
      ) : token ? (
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            const input = validate(resetPasswordSchema, { ...values(e), token })
            if (input) reset.mutate(input)
          }}
        >
          <FormError>{errors.form}</FormError>
          <TextField
            label="Contraseña nueva"
            name="password"
            type="password"
            autoComplete="new-password"
            error={errors.password}
            hint="Al menos 10 caracteres."
          />
          <button className="btn btn-primary h-10 w-full" disabled={reset.isPending}>
            Cambiar contraseña
          </button>
        </form>
      ) : (
        <p>Al enlace le falta una parte. Ábrelo de nuevo desde el correo.</p>
      )}
    </AuthLayout>
  )
}

const enterAsGuest = () => queryClient.setQueryData(meQuery.queryKey, null)
