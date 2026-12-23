import { createHash, randomBytes } from 'node:crypto'
import { jwtVerify, SignJWT } from 'jose'
import { config } from '../config.ts'

const key = new TextEncoder().encode(config.JWT_SECRET)

export const randomToken = (bytes: number) => randomBytes(bytes).toString('base64url')
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

export function signSession(session: { id: string; userId: string; expiresAt: Date }) {
  return new SignJWT({ sid: session.id })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(session.expiresAt)
    .sign(key)
}

export async function verifySession(token: string) {
  try {
    const { payload } = await jwtVerify<{ sid: string }>(token, key, {
      algorithms: ['HS256'],
      requiredClaims: ['sub', 'sid', 'exp'],
    })
    return { sessionId: payload.sid, userId: payload.sub! }
  } catch {
    return null
  }
}
