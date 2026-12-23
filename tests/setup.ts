import { databaseUrl } from './databases.ts'

process.env.DATABASE_URL = databaseUrl(process.env.VITEST_POOL_ID!)
