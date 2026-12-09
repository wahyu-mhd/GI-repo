import 'server-only'

import { createSupabaseServerClient } from '@/lib/supabase/server'

export const appRoles = ['student', 'teacher', 'superuser'] as const
export type AppRole = (typeof appRoles)[number]

export type AuthProfile = {
  id: string
  displayName: string
  role: AppRole
  canManageStudents: boolean
}

export type AuthContext = {
  user: { id: string; email?: string }
  profile: AuthProfile
}

function isAppRole(value: unknown): value is AppRole {
  return typeof value === 'string' && appRoles.includes(value as AppRole)
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return null

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, display_name, role, can_manage_students')
    .eq('id', data.user.id)
    .maybeSingle()

  if (profileError || !profile || !isAppRole(profile.role)) return null

  return {
    user: { id: data.user.id, email: data.user.email },
    profile: {
      id: profile.id,
      displayName: profile.display_name ?? data.user.email ?? 'User',
      role: profile.role,
      canManageStudents: Boolean(profile.can_manage_students),
    },
  }
}

export async function requireAuth(): Promise<AuthContext> {
  const context = await getAuthContext()
  if (!context) throw new Error('UNAUTHENTICATED')
  return context
}

export function hasRole(context: AuthContext, roles: readonly AppRole[]) {
  return roles.includes(context.profile.role)
}
