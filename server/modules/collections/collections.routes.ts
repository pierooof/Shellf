import { Router } from 'express'
import * as controller from './collections.controller.ts'

export const collectionRoutes = Router()
  .get('/', controller.list)
  .post('/', controller.create)
  .get('/:id', controller.show)
  .patch('/:id', controller.update)
  .delete('/:id', controller.remove)
  .post('/:id/items', controller.addItem)
  .put('/:id/items/order', controller.orderItems)
  .delete('/:id/items/:resourceId', controller.removeItem)

export const publicCollectionRoutes = Router().get('/:shareId', controller.showPublic)
