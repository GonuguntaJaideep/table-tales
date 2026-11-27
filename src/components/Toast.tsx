import './Toast.css'

/** A short message that floats at the bottom of the screen.
    Pass a new `messageKey` each time so the entrance animation replays.
    The outer region is always on the page, because screen readers only announce
    changes inside a live region that already exists. */
export function Toast({ message, messageKey }: { message: string | null; messageKey: number }) {
  return (
    <div role="status" aria-live="polite">
      {message && (
        <div className="toast" key={messageKey}>
          {message}
        </div>
      )}
    </div>
  )
}
