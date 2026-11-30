/** Small line icons for the three kinds of vessel the table can hold.
    One stroke width and one size so they read as a family. */
export type VesselKind = 'plate' | 'bowl' | 'drink'

export function VesselIcon({ kind, size = 16 }: { kind: VesselKind; size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false"
    >
      {kind === 'plate' && (
        <>
          <circle cx="10" cy="10" r="8" />
          <circle cx="10" cy="10" r="4.6" />
        </>
      )}
      {kind === 'bowl' && (
        <>
          <path d="M2.5 8h15a7.5 7.5 0 0 1-15 0z" />
          <path d="M7 17.5h6" />
        </>
      )}
      {kind === 'drink' && <path d="M4.8 3h10.4l-1.3 13.1a1 1 0 0 1-1 .9H7.1a1 1 0 0 1-1-.9z" />}
    </svg>
  )
}
