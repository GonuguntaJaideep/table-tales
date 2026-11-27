import { useState } from 'react'
import { Card } from '../features/card/Card'
import { Choose } from '../features/choose/Choose'
import { Landing } from '../features/landing/Landing'

type View = 'landing' | 'choose' | 'card'

/** Top level: which of the three screens is showing.
    A tiny piece of state is enough here, so there is no router yet. */
export function App() {
  const [view, setView] = useState<View>('landing')

  if (view === 'landing') return <Landing onStart={() => setView('choose')} />
  if (view === 'choose') return <Choose onExit={() => setView('landing')} onPlate={() => setView('card')} />
  return <Card onBack={() => setView('choose')} />
}
