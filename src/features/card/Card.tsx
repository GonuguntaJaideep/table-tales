import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Button } from '../../components/Button'
import { useCravingStore } from '../../store/useCravingStore'
import { CardPreview } from './CardPreview'
import { NOTE_MAX_LENGTH } from './cardConfig'
import { canShareFile, cardToPng, downloadFile, EXPORT_FILENAME, shareFile } from './exportCard'
import './Card.css'

type Status = 'idle' | 'saving' | 'done' | 'error'

/** Resolves after the browser has painted at least once, so style changes are on screen. */
const nextPaint = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

/** Can this browser open the system share sheet with a picture? Checked once with a stand-in file. */
const SHARE_SUPPORTED = canShareFile(new File([], EXPORT_FILENAME, { type: 'image/png' }))

/** Screen 2: see your plated craving as a card, add an optional note, and save or share it. */
export function Card({ onBack }: { onBack: () => void }) {
  const order = useCravingStore((s) => s.order)
  const note = useCravingStore((s) => s.note)
  const setNote = useCravingStore((s) => s.setNote)

  const cardRef = useRef<HTMLElement>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [exporting, setExporting] = useState(false)

  // The "Saved" confirmation fades away by itself.
  useEffect(() => {
    if (status !== 'done') return
    const timer = setTimeout(() => setStatus('idle'), 3000)
    return () => clearTimeout(timer)
  }, [status])

  /** Freezes the card (flat, no animation), takes the picture, then unfreezes it. */
  async function makePng(): Promise<File> {
    const card = cardRef.current
    if (!card) throw new Error('The card is not on screen.')
    setExporting(true)
    try {
      await nextPaint()
      return await cardToPng(card)
    } finally {
      setExporting(false)
    }
  }

  async function run(action: (file: File) => Promise<void> | void) {
    setStatus('saving')
    try {
      await action(await makePng())
      setStatus('done')
    } catch (error) {
      console.error('Saving the card failed', error)
      setStatus('error')
    }
  }

  const handleDownload = () => run((file) => downloadFile(file))
  const handleShare = () =>
    run(async (file) => {
      const shared = await shareFile(file, 'My craving')
      if (!shared) setStatus('idle') // they closed the share sheet; not an error
    })

  if (order.length === 0) {
    return (
      <main className="card-screen card-screen--empty">
        <h1 tabIndex={-1} data-screen-focus>Nothing on the table yet</h1>
        <p>Pick something you're craving and it will show up here.</p>
        <Button onClick={onBack}>Choose something</Button>
      </main>
    )
  }

  const saving = status === 'saving'

  const step = (n: number) => ({ '--step': n }) as CSSProperties

  return (
    <main className="card-screen">
      <header className="card-screen__bar rise" style={step(0)}>
        <Button variant="ghost" className="card-screen__back" onClick={onBack}>← Back</Button>
        <span className="card-screen__bar-title">Your craving card</span>
      </header>

      <div className="card-screen__stage rise" style={step(1)}>
        <CardPreview ref={cardRef} order={order} note={note} exporting={exporting} />
      </div>

      <div className="card-screen__dock-wrap rise" style={step(2)}>
        <p className="card-screen__status" role="status">
          {status === 'done' && 'Saved ✓'}
          {status === 'error' && <span className="card-screen__error">Couldn't save your card. Please try again.</span>}
        </p>
        <div className="card-screen__dock">
          <label className="card-screen__note">
            <span className="card-screen__note-icon" aria-hidden>✎</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={NOTE_MAX_LENGTH}
              placeholder="Add a note, e.g. rainy day comfort"
              aria-label="Add a note (optional)"
            />
            <small aria-live="polite" className={note.length > 0 ? 'is-visible' : undefined}>{note.length}/{NOTE_MAX_LENGTH}</small>
          </label>
          <div className="card-screen__actions">
            {SHARE_SUPPORTED && (
              <Button variant="ghost" onClick={handleShare} disabled={saving}>Share</Button>
            )}
            <Button onClick={handleDownload} disabled={saving}>{saving ? 'Saving…' : 'Download PNG'}</Button>
          </div>
        </div>
      </div>
    </main>
  )
}
