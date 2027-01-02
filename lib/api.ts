type ApiInit = Omit<RequestInit, 'body' | 'method'> & {
  body?: unknown
}

const inFlightGets = new Map<string, Promise<Response>>()

const isBodyInit = (body: unknown): body is BodyInit => {
  return (
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    body instanceof Blob ||
    typeof body === 'string'
  )
}

const buildRequestInit = (init: ApiInit, method?: string): RequestInit => {
  const { body, headers, ...rest } = init
  const mergedHeaders = new Headers(headers)
  const requestInit: RequestInit = {
    ...rest,
    method,
    headers: mergedHeaders,
  }

  if (body !== undefined) {
    if (isBodyInit(body)) {
      requestInit.body = body
    } else {
      requestInit.body = JSON.stringify(body)
      if (!mergedHeaders.has('Content-Type')) {
        mergedHeaders.set('Content-Type', 'application/json')
      }
    }
  }

  return requestInit
}

export const apiFetch = (path: string, init: ApiInit & { method?: string } = {}) => {
  const requestInit = buildRequestInit(init, init.method)
  return fetch(path, requestInit)
}

export const apiGet = (path: string, init: ApiInit = {}) =>
  (() => {
    const requestInit = buildRequestInit(init, 'GET')
    const headers = Array.from(new Headers(requestInit.headers).entries()).sort(([a], [b]) => a.localeCompare(b))
    const key = JSON.stringify({ path, cache: requestInit.cache, credentials: requestInit.credentials, headers })
    let request = inFlightGets.get(key)
    if (!request) {
      request = fetch(path, requestInit).finally(() => inFlightGets.delete(key))
      inFlightGets.set(key, request)
    }
    return request.then(response => response.clone())
  })()

export const apiPost = (path: string, body: unknown, init: ApiInit = {}) =>
  apiFetch(path, { ...init, method: 'POST', body })

export const apiPut = (path: string, body: unknown, init: ApiInit = {}) =>
  apiFetch(path, { ...init, method: 'PUT', body })

export const apiPatch = (path: string, body: unknown, init: ApiInit = {}) =>
  apiFetch(path, { ...init, method: 'PATCH', body })

export const apiDelete = (path: string, init: ApiInit = {}) =>
  apiFetch(path, { ...init, method: 'DELETE' })
