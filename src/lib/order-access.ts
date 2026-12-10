import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

export function createOrderAccessToken() {
  const token = randomBytes(24).toString('hex')
  return { token, hash: hashOrderAccessToken(token) }
}

export function hashOrderAccessToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export function matchesOrderAccessToken(token: string, expectedHash?: string | null) {
  if (!token || !expectedHash) return false
  const actual = Buffer.from(hashOrderAccessToken(token), 'hex')
  const expected = Buffer.from(expectedHash, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
