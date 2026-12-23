import type { RequestHandler } from 'express'
import {
  addItemSchema,
  createCollectionSchema,
  orderItemsSchema,
  updateCollectionSchema,
} from '../../../shared/schemas/collection.ts'
import { notFound } from '../../lib/errors.ts'
import { parse, parseId } from '../../middlewares/validate.ts'
import * as service from './collections.service.ts'

export const list: RequestHandler = async (req, res) => {
  res.json(await service.listCollections(req.userId))
}

export const create: RequestHandler = async (req, res) => {
  res.status(201).json(await service.createCollection(req.userId, parse(createCollectionSchema, req.body)))
}

export const show: RequestHandler = async (req, res) => {
  res.json(await service.getCollection(req.userId, parseId(req.params.id)))
}

export const update: RequestHandler = async (req, res) => {
  const id = parseId(req.params.id)
  res.json(await service.updateCollection(req.userId, id, parse(updateCollectionSchema, req.body)))
}

export const remove: RequestHandler = async (req, res) => {
  await service.deleteCollection(req.userId, parseId(req.params.id))
  res.sendStatus(204)
}

export const addItem: RequestHandler = async (req, res) => {
  const { resourceId } = parse(addItemSchema, req.body)
  await service.addItem(req.userId, parseId(req.params.id), resourceId)
  res.sendStatus(204)
}

export const removeItem: RequestHandler = async (req, res) => {
  await service.removeItem(req.userId, parseId(req.params.id), parseId(req.params.resourceId))
  res.sendStatus(204)
}

export const orderItems: RequestHandler = async (req, res) => {
  const { resourceIds } = parse(orderItemsSchema, req.body)
  await service.orderItems(req.userId, parseId(req.params.id), resourceIds)
  res.sendStatus(204)
}

export const showPublic: RequestHandler = async (req, res) => {
  const shareId = String(req.params.shareId)
  if (!/^[\w-]+$/.test(shareId)) throw notFound('Colección no encontrada')
  res.json(await service.getPublicCollection(shareId))
}
