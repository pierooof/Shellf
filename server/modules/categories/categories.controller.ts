import type { RequestHandler } from 'express'
import { categorySchema } from '../../../shared/schemas/resource.ts'
import { parse, parseId } from '../../middlewares/validate.ts'
import * as service from './categories.service.ts'

export const list: RequestHandler = async (req, res) => {
  res.json(await service.listCategories(req.userId))
}

export const create: RequestHandler = async (req, res) => {
  const { name } = parse(categorySchema, req.body)
  res.status(201).json(await service.createCategory(req.userId, name))
}

export const update: RequestHandler = async (req, res) => {
  const id = parseId(req.params.id)
  const { name } = parse(categorySchema, req.body)
  res.json(await service.renameCategory(req.userId, id, name))
}

export const remove: RequestHandler = async (req, res) => {
  await service.deleteCategory(req.userId, parseId(req.params.id))
  res.sendStatus(204)
}
