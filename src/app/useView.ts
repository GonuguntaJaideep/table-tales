import { useCallback, useSyncExternalStore } from 'react'
import { hashFor, parseView, type View } from './routes'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/**
 * Which screen is showing, kept in the address bar (#/choose, #/card).
 * That makes the browser's Back and Forward buttons, refresh and links all work
 * without a router library. `go` adds a history entry, so Back returns to the previous screen.
 */
export function useView(): [View, (view: View) => void] {
  const view = useSyncExternalStore(subscribe, () => parseView(window.location.hash))
  const go = useCallback((next: View) => {
    window.location.hash = hashFor(next)
  }, [])
  return [view, go]
}
