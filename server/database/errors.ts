import { Prisma } from '../../generated/prisma/client.ts'

const hasCode = (error: unknown, code: string) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code

export const isUniqueViolation = (error: unknown) => hasCode(error, 'P2002')
export const isMissingRecord = (error: unknown) => hasCode(error, 'P2025')
