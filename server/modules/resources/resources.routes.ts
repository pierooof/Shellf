import { Router } from 'express'
import * as controller from './resources.controller.ts'

export const resourceRoutes = Router()
  .get('/', controller.list)
  .post('/', controller.create)
  .get('/:id', controller.show)
  .patch('/:id', controller.update)
  .delete('/:id', controller.remove)

export const tagRoutes = Router().get('/', controller.tags)
