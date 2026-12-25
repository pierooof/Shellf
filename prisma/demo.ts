import { prisma } from '../server/database/client.ts'
import { hashPassword } from '../server/lib/password.ts'
import { randomToken } from '../server/lib/token.ts'
import { DEMO_USER_ID } from '../shared/demo.ts'
import { fillLibrary } from './library.ts'

// A diferencia de seed.ts, sirve para producción: solo borra y crea la cuenta con este id.
await prisma.user.deleteMany({ where: { id: DEMO_USER_ID } })
await prisma.user.create({
  data: {
    id: DEMO_USER_ID,
    // Sin dominio completo: los formularios lo rechazan, así que nadie puede registrarlo ni recibir correo en él.
    email: 'demo@shellf',
    name: 'Demo',
    // Nadie conoce esta contraseña: solo se entra con el botón.
    passwordHash: await hashPassword(randomToken(32)),
  },
})
await fillLibrary(DEMO_USER_ID)

console.log('Datos de la demo creados. El botón aparece con DEMO_ENABLED=true.')
await prisma.$disconnect()
