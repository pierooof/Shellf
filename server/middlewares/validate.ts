import { z } from 'zod'
import { notFound } from '../lib/errors.ts'

/** Valida y tipa la entrada. El ZodError lo convierte en 400 el middleware de errores. */
export const parse = <T extends z.ZodType>(schema: T, input: unknown): z.output<T> => schema.parse(input ?? {})

/** Un id con formato imposible es, para quien llama, un recurso que no existe. */
export function parseId(value: unknown): string {
  const result = z.uuid().safeParse(value)
  if (!result.success) throw notFound()
  return result.data
}
