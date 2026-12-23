import type { RequestHandler } from 'express'
import { createResourceSchema, listResourcesSchema, updateResourceSchema } from '../../../shared/schemas/resource.ts'
import { parse, parseId } from '../../middlewares/validate.ts'
import * as service from './resources.service.ts'

export const list: RequestHandler = async (req, res) => {
  res.json(await service.listResources(req.userId, parse(listResourcesSchema, req.query)))
}

export const create: RequestHandler = async (req, res) => {
  res.status(201).json(await service.createResource(req.userId, parse(createResourceSchema, req.body)))
}

export const show: RequestHandler = async (req, res) => {
  res.json(await service.getResource(req.userId, parseId(req.params.id)))
}

export const update: RequestHandler = async (req, res) => {
  const id = parseId(req.params.id)
  res.json(await service.updateResource(req.userId, id, parse(updateResourceSchema, req.body)))
}

export const remove: RequestHandler = async (req, res) => {
  await service.deleteResource(req.userId, parseId(req.params.id))
  res.sendStatus(204)
}

export const tags: RequestHandler = async (req, res) => {
  res.json(await service.listTags(req.userId))
}
