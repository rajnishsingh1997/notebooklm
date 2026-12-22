import { Outlet } from 'react-router'
import { Footer } from '@/components/footer'
import { Header } from '@/components/header'

export function RootLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <Header />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
