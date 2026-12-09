import type { ReactNode } from 'react'

import { WorkspaceShell } from '@/components/layouts/WorkspaceShell'

export default function SuperuserLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell role="superuser">{children}</WorkspaceShell>
}
