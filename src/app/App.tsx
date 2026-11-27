import { useState } from 'react'
import { Landing } from '../features/landing/Landing'
import { Studio } from '../features/studio/Studio'

/** Top level: decides whether to show the landing page or the studio.
    A tiny piece of state is enough here, so there is no router yet. */
export function App() {
  const [view, setView] = useState<'landing' | 'studio'>('landing')

  return view === 'landing' ? (
    <Landing onStart={() => setView('studio')} />
  ) : (
    <Studio onExit={() => setView('landing')} />
  )
}
