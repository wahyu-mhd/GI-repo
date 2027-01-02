import { describe, expect, it } from 'vitest'
import { checkRateLimit } from '@/lib/rateLimit'

describe('request limits', () => {
  it('allows requests within the configured window and reports remaining capacity', () => {
    const first = checkRateLimit(`within-window-${crypto.randomUUID()}`, { limit: 2, windowSeconds: 60 })
    expect(first.allowed).toBe(true)
    expect(first.remaining).toBe(1)
  })

  it('blocks requests after the configured limit', () => {
    const key = `blocked-${crypto.randomUUID()}`
    expect(checkRateLimit(key, { limit: 1, windowSeconds: 60 }).allowed).toBe(true)
    const second = checkRateLimit(key, { limit: 1, windowSeconds: 60 })
    expect(second.allowed).toBe(false)
    expect(second.remaining).toBe(0)
  })
})
