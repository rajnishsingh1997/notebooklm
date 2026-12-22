import { DashboardHome } from '@/features/workspaces'
import { authClient } from '@/lib/auth-client'

export function DashboardPage() {
  const { data: session } = authClient.useSession()

  return <DashboardHome userName={session?.user.name} />
}
