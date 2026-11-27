import { Button } from '../../components/Button'
import { useCravingStore } from '../../store/useCravingStore'
import { CardPreview } from './CardPreview'
import { NOTE_MAX_LENGTH } from './cardConfig'
import './Card.css'

/** Screen 2: see your plated craving as a card, and add an optional note. */
export function Card({ onBack }: { onBack: () => void }) {
  const order = useCravingStore((s) => s.order)
  const note = useCravingStore((s) => s.note)
  const setNote = useCravingStore((s) => s.setNote)

  if (order.length === 0) {
    return (
      <main className="card-screen card-screen--empty">
        <h1>Nothing on the table yet</h1>
        <p>Pick something you're craving and it will show up here.</p>
        <Button onClick={onBack}>Choose something</Button>
      </main>
    )
  }

  return (
    <main className="card-screen">
      <div className="card-screen__stage">
        <CardPreview order={order} note={note} />
      </div>

      <aside className="card-screen__panel">
        <h2>Make it yours</h2>
        <label className="card-screen__field">
          <span>Add a note (optional)</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={NOTE_MAX_LENGTH}
            rows={3}
            placeholder="Rainy day comfort, come over?"
          />
          <small aria-live="polite">{note.length}/{NOTE_MAX_LENGTH}</small>
        </label>
        <Button variant="ghost" onClick={onBack}>← Back to choosing</Button>
      </aside>
    </main>
  )
}
