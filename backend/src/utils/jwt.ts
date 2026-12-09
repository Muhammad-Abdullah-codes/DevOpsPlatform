import jwt, { type SignOptions } from 'jsonwebtoken'

export interface AccessTokenPayload {
  sub: string
  tv: number
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET is not configured')
  }
  return secret
}

export function signAccessToken(userId: number, tokenVersion: number): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN ||
    '2h') as SignOptions['expiresIn']
  return jwt.sign({ sub: String(userId), tv: tokenVersion }, getJwtSecret(), {
    expiresIn,
  })
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, getJwtSecret())
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof (decoded as { tv?: unknown }).tv !== 'number'
  ) {
    throw new Error('Malformed token payload')
  }
  return {
    sub: decoded.sub,
    tv: (decoded as { tv: number }).tv,
  }
}
