import { createRoot } from 'react-dom/client'
import './style.css'

function Foundation() {
  return (
    <main className="grid min-h-screen place-content-center bg-slate-950 p-6 text-white">
      <p className="text-xs font-semibold uppercase tracking-widest text-teal-300">Local development</p>
      <h1 className="my-3 text-4xl font-semibold tracking-tight">Trade Helper</h1>
      <p className="text-slate-300">Market data is unavailable. No providers are connected.</p>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Foundation />)
