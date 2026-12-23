import type { RequestHandler } from 'express'
import { changePasswordSchema, deleteAccountSchema, updateProfileSchema } from '../../../shared/schemas/auth.ts'
import { clearSessionCookie } from '../../middlewares/auth.ts'
import { parse } from '../../middlewares/validate.ts'
import * as service from './profile.service.ts'

export const show: RequestHandler = async (req, res) => {
  res.json(await service.getProfile(req.userId))
}

export const update: RequestHandler = async (req, res) => {
  const { name } = parse(updateProfileSchema, req.body)
  res.json(await service.updateProfile(req.userId, name))
}

export const changePassword: RequestHandler = async (req, res) => {
  const { currentPassword, newPassword } = parse(changePasswordSchema, req.body)
  await service.changePassword(req.userId, req.sessionId, currentPassword, newPassword)
  res.sendStatus(204)
}

export const destroy: RequestHandler = async (req, res) => {
  const { password } = parse(deleteAccountSchema, req.body)
  await service.deleteAccount(req.userId, password)
  clearSessionCookie(res)
  res.sendStatus(204)
}
