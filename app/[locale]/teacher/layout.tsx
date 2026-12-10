'use client'

import type { ReactNode } from 'react'

import { WorkspaceShell } from '@/components/layouts/WorkspaceShell'

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell role="teacher">{children}</WorkspaceShell>
}
