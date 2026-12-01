import { useEffect, useRef } from 'react'
import { Card } from '../features/card/Card'
import { Choose } from '../features/choose/Choose'
import LandingPage from '../features/landing/LandingPage'
import { useCravingStore } from '../store/useCravingStore'
import { useView } from './useView'

/** Top level: shows whichever of the three screens the address points at. */
export function App() {
  const [view, go] = useView()
  const loadOwnPhotos = useCravingStore((s) => s.loadOwnPhotos)
  useEffect(() => void loadOwnPhotos(), [loadOwnPhotos]) // bring back the person's own dish photos

  // When the screen changes, start at the top and move keyboard/screen-reader focus to the
  // new screen's main heading, so people don't have to hunt for where they are.
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('[data-screen-focus]')?.focus({ preventScroll: true })
  }, [view])

  if (view === 'landing') return <LandingPage onComplete={() => go('choose')} />
  if (view === 'choose') return <Choose onExit={() => go('landing')} onPlate={() => go('card')} />
  return <Card onBack={() => go('choose')} />
}
