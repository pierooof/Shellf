import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'

const PARAMS = { N: 2 ** 15, r: 8, p: 3 }
const KEY_LENGTH = 32

function derive(password: string, salt: Buffer, { N, r, p }: typeof PARAMS) {
  const options: ScryptOptions = { N, r, p, maxmem: 256 * N * r }
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, options, (err, key) => (err ? reject(err) : resolve(key))),
  )
}

/** Formato: scrypt$N$r$p$sal$clave. Los parámetros van dentro para poder subirlos sin invalidar hashes. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await derive(password, salt, PARAMS)
  return ['scrypt', PARAMS.N, PARAMS.r, PARAMS.p, salt.toString('base64'), key.toString('base64')].join('$')
}

/** Con `null` hace el mismo trabajo y devuelve false: así el tiempo no delata si la cuenta existe. */
export async function verifyPassword(password: string, stored: string | null) {
  if (!stored) {
    await derive(password, randomBytes(16), PARAMS)
    return false
  }
  const [, N, r, p, salt, key] = stored.split('$')
  const actual = await derive(password, Buffer.from(salt!, 'base64'), { N: Number(N), r: Number(r), p: Number(p) })
  return timingSafeEqual(actual, Buffer.from(key!, 'base64'))
}
