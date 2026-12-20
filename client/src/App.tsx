import { Footer } from '@/components/footer'
import { Header } from '@/components/header'

function App() {
  return (
    <div className="flex min-h-svh flex-col">
      <Header />
      <main className="flex-1 px-4 py-8" />
      <Footer />
    </div>
  )
}

export default App
