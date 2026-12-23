import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'
import { AppError, notFound } from '../lib/errors.ts'

export const apiNotFound: RequestHandler = () => {
  throw notFound('Ruta no encontrada')
}

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {}
    for (const issue of error.issues) fields[String(issue.path[0] ?? 'form')] ??= issue.message
    return new AppError(400, 'VALIDATION', 'Revisa los campos marcados.', { fields })
  }
  // Errores de express.json: JSON mal formado o cuerpo demasiado grande.
  const status = (error as { status?: number }).status
  if (status === 413) return new AppError(413, 'TOO_LARGE', 'El contenido es demasiado grande.')
  if (status && status >= 400 && status < 500) return new AppError(status, 'BAD_REQUEST', 'Petición no válida.')
  console.error(error)
  return new AppError(500, 'INTERNAL', 'Algo ha fallado. Inténtalo de nuevo.')
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)
  const { status, code, message, extra } = toAppError(error)
  res.status(status).json({ error: { code, message, ...extra } })
}
