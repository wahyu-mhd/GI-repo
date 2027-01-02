import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiGet, apiPost } from '@/lib/api'

describe('API request helper integration', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('serializes JSON request bodies and sets the content type', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)

    await apiPost('/api/courses', { title: 'Test course' })

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/courses',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ title: 'Test course' }),
      })
    )
    const [, init] = fetchMock.mock.calls[0]
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json')
  })

  it('preserves request options for GET calls', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]'))
    vi.stubGlobal('fetch', fetchMock)

    await apiGet('/api/courses', { cache: 'no-store', headers: { 'x-test': 'true' } })

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/courses',
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    )
    const [, init] = fetchMock.mock.calls[0]
    expect(new Headers(init.headers).get('x-test')).toBe('true')
  })

  it('deduplicates concurrent identical GET requests while returning readable responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"ok":true}'))
    vi.stubGlobal('fetch', fetchMock)

    const [first, second] = await Promise.all([
      apiGet('/api/auth/me', { cache: 'no-store' }),
      apiGet('/api/auth/me', { cache: 'no-store' }),
    ])

    expect(fetchMock).toHaveBeenCalledOnce()
    await expect(first.json()).resolves.toEqual({ ok: true })
    await expect(second.json()).resolves.toEqual({ ok: true })
  })
})
