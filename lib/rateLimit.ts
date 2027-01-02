type RateLimitResult = {
  allowed: boolean
  limit: number
  remaining: number
  resetAt: number
}

type Entry = { count: number; resetAt: number }

const entries = new Map<string, Entry>()

function numberFromEnv(name: string, fallback: number) {
  const value = Number(process.env[name])
  return Number.isFinite(value) && value > 0 ? value : fallback
}

export function checkRateLimit(key: string, options: { limit?: number; windowSeconds?: number } = {}): RateLimitResult {
  const limit = options.limit ?? numberFromEnv('RATE_LIMIT_MAX_REQUESTS', 120)
  const windowMs = (options.windowSeconds ?? numberFromEnv('RATE_LIMIT_WINDOW_SECONDS', 60)) * 1000
  const now = Date.now()
  const current = entries.get(key)
  const entry = !current || current.resetAt <= now
    ? { count: 0, resetAt: now + windowMs }
    : current

  entry.count += 1
  entries.set(key, entry)

  if (entries.size > 10_000) {
    for (const [entryKey, value] of entries) {
      if (value.resetAt <= now) entries.delete(entryKey)
    }
  }

  return {
    allowed: entry.count <= limit,
    limit,
    remaining: Math.max(0, limit - entry.count),
    resetAt: entry.resetAt,
  }
}

