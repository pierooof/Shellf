import { config } from '../server/config.ts'
import { prisma } from '../server/database/client.ts'
import { register } from '../server/modules/auth/auth.service.ts'
import { fillLibrary } from './library.ts'

const DEMO = { email: 'demo@shellf.local', name: 'Demo', password: 'shellf-demo' }

if (config.NODE_ENV === 'production') throw new Error('Los datos de ejemplo son solo para desarrollo.')

await prisma.user.deleteMany({ where: { email: DEMO.email } })
const { user } = await register(DEMO)
await fillLibrary(user.id)

console.log(`Datos de ejemplo creados. Entra con ${DEMO.email} y la contraseña de prisma/seed.ts.`)
await prisma.$disconnect()
