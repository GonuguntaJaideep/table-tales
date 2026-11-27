import './Toast.css'

/** A short message that floats at the bottom of the screen.
    Pass a new `messageKey` each time so the entrance animation replays. */
export function Toast({ message, messageKey }: { message: string | null; messageKey: number }) {
  if (!message) return null
  return (
    <div className="toast" role="status" key={messageKey}>
      {message}
    </div>
  )
}
