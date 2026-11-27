export type View = 'landing' | 'choose' | 'card'

/** The part of the address after the # for each screen, e.g. yoursite.com/#/choose */
const PATHS: Record<View, string> = {
  landing: '#/',
  choose: '#/choose',
  card: '#/card',
}

/** Works out which screen an address points at. Anything unrecognised shows the landing page. */
export function parseView(hash: string): View {
  const path = hash.replace(/\/+$/, '') // ignore a trailing slash
  if (path === '#/choose') return 'choose'
  if (path === '#/card') return 'card'
  return 'landing'
}

export function hashFor(view: View): string {
  return PATHS[view]
}
