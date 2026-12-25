import { Router } from 'express'
import type { SendMail } from '../../lib/mailer.ts'
import { authLimiter } from '../../middlewares/rateLimit.ts'
import * as controller from './auth.controller.ts'

export const authRoutes = (sendMail: SendMail, limit: number) =>
  Router()
    .post('/register', authLimiter(limit), controller.register)
    .post('/login', authLimiter(limit), controller.login)
    .get('/demo', controller.demoStatus)
    .post('/demo', authLimiter(limit), controller.enterDemo)
    .post('/logout', controller.logout)
    .post('/forgot-password', authLimiter(limit), controller.forgotPassword(sendMail))
    .post('/reset-password', authLimiter(limit), controller.resetPassword)
