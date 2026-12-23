export class AppError extends Error {
  status: number
  code: string
  extra: object

  constructor(status: number, code: string, message: string, extra: object = {}) {
    super(message)
    this.status = status
    this.code = code
    this.extra = extra
  }
}

export const notFound = (what = 'Recurso no encontrado') => new AppError(404, 'NOT_FOUND', what)
export const invalidField = (field: string, message: string) =>
  new AppError(400, 'VALIDATION', 'Revisa los campos marcados.', { fields: { [field]: message } })
