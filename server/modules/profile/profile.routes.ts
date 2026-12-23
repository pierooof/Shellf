import { Router } from 'express'
import { authLimiter } from '../../middlewares/rateLimit.ts'
import * as controller from './profile.controller.ts'

export const profileRoutes = (limit: number) =>
  Router()
    .get('/', controller.show)
    .patch('/', controller.update)
    .delete('/', authLimiter(limit), controller.destroy)
    .put('/password', authLimiter(limit), controller.changePassword)
