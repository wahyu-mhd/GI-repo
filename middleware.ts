// middleware.ts
import { NextRequest, NextResponse } from 'next/server'
import createIntlMiddleware from 'next-intl/middleware'
import { createServerClient } from '@supabase/ssr'
import { checkRateLimit } from './lib/rateLimit'

import { defaultLocale, localePrefix, locales } from './i18n'

const intlMiddleware = createIntlMiddleware({
  locales,
  defaultLocale,
  localePrefix,
})

// Adjust these to match your route groups
const PROTECTED_PREFIXES = ['/teacher', '/student', '/superuser']

function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))
}

function stripLocale(pathname: string) {
  // builds a regex like /^(\/)(en|id)(?=\/|$)/
  const localeGroup = locales.map((l) => l.replace('-', '\\-')).join('|')
  const re = new RegExp(`^/(${localeGroup})(?=/|$)`)
  return pathname.replace(re, '')
}

function getLocalePrefixFromPath(pathname: string) {
  const localeGroup = locales.map((l) => l.replace('-', '\\-')).join('|')
  const re = new RegExp(`^/(${localeGroup})(?=/|$)`)
  const match = pathname.match(re)
  return match ? `/${match[1]}` : ''
}

function roleForPath(pathname: string) {
  if (pathname.startsWith('/student')) return 'student'
  if (pathname.startsWith('/teacher')) return 'teacher'
  if (pathname.startsWith('/superuser')) return 'superuser'
  return null
}

export default async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith('/api/')) {
    const forwardedFor = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    const clientKey = forwardedFor || req.headers.get('x-real-ip') || 'unknown-client'
    const isAuthEndpoint = req.nextUrl.pathname.startsWith('/api/auth/')
    const result = checkRateLimit(`${isAuthEndpoint ? 'auth' : 'api'}:${clientKey}`, {
      limit: isAuthEndpoint ? 10 : undefined,
    })
    const response = NextResponse.next()
    response.headers.set('X-RateLimit-Limit', String(result.limit))
    response.headers.set('X-RateLimit-Remaining', String(result.remaining))
    response.headers.set('X-RateLimit-Reset', String(Math.ceil(result.resetAt / 1000)))
    if (!result.allowed) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429, headers: response.headers })
    }
    return response
  }

  // 1) next-intl first (may rewrite)
  const intlResponse = intlMiddleware(req)

  // 2) response we can set cookies on
  const res = intlResponse ?? NextResponse.next()

  // 3) Supabase middleware client: read cookies from req, write to res
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            res.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  // 4) Refresh session
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // 5) Basic auth gate for protected areas (locale-aware)
  const pathname = req.nextUrl.pathname
  const noLocalePath = stripLocale(pathname)

  let profileRole: string | null = null
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()
    profileRole = profile?.role ?? null
  }

  const requiredRole = roleForPath(noLocalePath)
  const hasAccess = requiredRole === 'teacher'
    ? profileRole === 'teacher' || profileRole === 'superuser'
    : profileRole === requiredRole

  if (isProtectedPath(noLocalePath) && (!user || !profileRole || !hasAccess)) {
    const url = req.nextUrl.clone()
    const localePathPrefix = getLocalePrefixFromPath(pathname)
    url.pathname = user && profileRole === 'superuser'
      ? `${localePathPrefix}/superuser`
      : user && profileRole === 'teacher'
        ? `${localePathPrefix}/teacher/courses`
        : user && profileRole === 'student'
          ? `${localePathPrefix}/student/courses`
          : `${localePathPrefix}/auth/login`
    if (!user) url.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(url, { headers: res.headers })
  }

  return res
}

export const config = {
  matcher: [
    '/api/:path*',
    // Start from next-intl default idea (exclude api/_next/files),
    // and also exclude common static assets explicitly.
    '/((?!api|_next|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)',
  ],
}
