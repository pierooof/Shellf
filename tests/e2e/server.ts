import { createApp } from '../../server/app.ts'
import { config } from '../../server/config.ts'
import { sendMail } from '../../server/lib/mailer.ts'

// La app real, sin los límites que frenarían los registros de la propia suite.
createApp({ sendMail, authLimit: 10_000, apiLimit: 100_000 }).listen(config.PORT)
