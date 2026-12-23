import { Router } from 'express'
import * as controller from './categories.controller.ts'

export const categoryRoutes = Router()
  .get('/', controller.list)
  .post('/', controller.create)
  .patch('/:id', controller.update)
  .delete('/:id', controller.remove)
