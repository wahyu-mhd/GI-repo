type ErrorContext = {
  path?: string
  method?: string
  requestId?: string
}

export async function reportError(error: unknown, context: ErrorContext = {}) {
  const message = error instanceof Error ? error.message : String(error)
  const webhook = process.env.ERROR_MONITORING_WEBHOOK_URL
  const payload = {
    message,
    name: error instanceof Error ? error.name : 'UnknownError',
    ...context,
    environment: process.env.NEXT_PUBLIC_APP_ENV ?? process.env.NODE_ENV ?? 'development',
    timestamp: new Date().toISOString(),
  }

  if (!webhook) {
    console.error('[application-error]', payload)
    return
  }

  try {
    await fetch(webhook, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
    })
  } catch (reportingError) {
    console.error('[application-error-reporting-failed]', reportingError)
  }
}

