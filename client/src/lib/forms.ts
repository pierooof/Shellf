import { useState } from 'react'
import type { z } from 'zod'
import { ApiError } from './api.ts'

type Errors = Record<string, string>

/** Valida con el mismo esquema que la API y reúne los errores de ambos por campo. */
export function useFormErrors() {
  const [errors, setErrors] = useState<Errors>({})

  function validate<T extends z.ZodType>(schema: T, input: unknown): z.output<T> | null {
    const result = schema.safeParse(input)
    if (result.success) {
      setErrors({})
      return result.data
    }
    const found: Errors = {}
    for (const issue of result.error.issues) found[String(issue.path[0] ?? 'form')] ??= issue.message
    setErrors(found)
    focusFirstInvalid()
    return null
  }

  function fail(error: unknown) {
    const fields = error instanceof ApiError ? error.fields : {}
    setErrors(Object.keys(fields).length ? fields : { form: (error as Error).message })
    focusFirstInvalid()
  }

  return { errors, validate, fail }
}

const focusFirstInvalid = () =>
  requestAnimationFrame(() => document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus())
