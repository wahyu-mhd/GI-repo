import { describe, expect, it } from 'vitest'
import { performance } from 'node:perf_hooks'
import { apiGet } from '@/lib/api'

describe('workflow performance smoke measurement', () => {
  it('records the request-helper overhead for a representative GET', async () => {
    const originalFetch = globalThis.fetch
    globalThis.fetch = async () => new Response('[]')
    const started = performance.now()

    await apiGet('/api/courses', { cache: 'no-store' })

    const elapsedMs = performance.now() - started
    globalThis.fetch = originalFetch

    console.info(`performance: apiGet /api/courses ${elapsedMs.toFixed(2)}ms`)
    expect(elapsedMs).toBeLessThan(1000)
  })
})
