import { createApp } from './app.ts'
import { config } from './config.ts'
import { prisma } from './database/client.ts'
import { sendMail } from './lib/mailer.ts'

const server = createApp({ sendMail }).listen(config.PORT, (error) => {
  if (error) throw error
  console.log(`DevVault escuchando en el puerto ${config.PORT}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => void prisma.$disconnect().then(() => process.exit(0)))
    server.closeIdleConnections()
  })
}
