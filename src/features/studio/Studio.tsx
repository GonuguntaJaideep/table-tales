import { Button } from '../../components/Button'
import './Studio.css'

/** The workspace layout. The areas below are placeholders that later
    milestones fill in: tray (M2-3), canvas (M4), tables (M5), export (M6). */
export function Studio({ onExit }: { onExit: () => void }) {
  return (
    <div className="studio">
      <header className="studio__bar">
        <button className="studio__brand" onClick={onExit}>Table Tales</button>
        <Button disabled>Export PNG</Button>
      </header>

      <aside className="studio__tray">
        <h2>Ingredients</h2>
        <div className="studio__dropzone">
          <span aria-hidden>📸</span>
          <p>Drop food photos here</p>
          <small>Coming in the next milestone</small>
        </div>
      </aside>

      <main className="studio__stage">
        <div className="studio__table">
          <p>Your table awaits</p>
        </div>
      </main>

      <aside className="studio__tables">
        <h2>Tables</h2>
        <div className="studio__swatches">
          <span className="swatch swatch--wood" />
          <span className="swatch swatch--linen" />
          <span className="swatch swatch--slate" />
        </div>
      </aside>
    </div>
  )
}
