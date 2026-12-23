import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { databaseUrl, WORKERS } from './databases.ts'

/** Crea y migra una base de datos por worker, para que los archivos se ejecuten en paralelo. */
export default async function setup() {
  await Promise.all(
    Array.from({ length: WORKERS }, (_, i) =>
      promisify(execFile)('npx', ['prisma', 'migrate', 'deploy'], {
        env: { ...process.env, DATABASE_URL: databaseUrl(i + 1) },
      }),
    ),
  )
}
