import { Navigate, Route, Routes } from 'react-router'
import { DashboardPage } from '@/pages/dashboard-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { RootLayout } from '@/pages/root-layout'
import { WorkspaceLayout } from '@/pages/workspace-layout'
import {
  SourceDetailPage,
  WorkspaceChatPage,
  WorkspaceLearnPage,
  WorkspaceSettingsPage,
  WorkspaceSourcesPage,
} from '@/pages/workspace-pages'

function App() {
  return (
    <Routes>
      {/* Pages with the app header and footer. */}
      <Route element={<RootLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Workspace pages use their own full-height sidebar layout. */}
      <Route path="workspace/:id" element={<WorkspaceLayout />}>
        <Route index element={<WorkspaceChatPage />} />
        <Route path="learn" element={<WorkspaceLearnPage />} />
        <Route path="sources" element={<WorkspaceSourcesPage />} />
        <Route path="sources/:sourceId" element={<SourceDetailPage />} />
        <Route path="settings" element={<WorkspaceSettingsPage />} />
      </Route>
    </Routes>
  )
}

export default App
