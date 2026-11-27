import { useRef, useState, type DragEvent } from 'react'
import { ACCEPTED_TYPES } from '../../lib/images'
import { cx } from '../../lib/classNames'
import './Dropzone.css'

type Props = {
  onFiles: (files: File[]) => void
  /** Smaller layout once the tray already has items. */
  compact?: boolean
}

/** Drag-and-drop area that also works as a click-to-browse button. */
export function Dropzone({ onFiles, compact }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isOver, setIsOver] = useState(false)

  function handleDrop(e: DragEvent) {
    e.preventDefault()
    setIsOver(false)
    onFiles(Array.from(e.dataTransfer.files))
  }

  return (
    <button
      type="button"
      className={cx('dropzone', compact && 'dropzone--compact', isOver && 'dropzone--over')}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault()
        setIsOver(true)
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={handleDrop}
    >
      <span className="dropzone__icon" aria-hidden>📸</span>
      <span className="dropzone__title">{compact ? 'Add more food' : 'Drop food photos here'}</span>
      {!compact && <span className="dropzone__hint">or click to browse · JPG, PNG, WebP</span>}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        multiple
        hidden
        onChange={(e) => {
          onFiles(Array.from(e.target.files ?? []))
          e.target.value = '' // allow picking the same file again
        }}
      />
    </button>
  )
}
