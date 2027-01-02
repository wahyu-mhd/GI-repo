import { reportError } from '@/lib/observability'

export async function onRequestError(
  error: unknown,
  request: { path: string; method: string },
) {
  await reportError(error, { path: request.path, method: request.method })
}

