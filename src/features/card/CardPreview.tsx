import { useMemo } from 'react'
import { cx } from '../../lib/classNames'
import { buildTable, type OrderLine } from '../plating/buildTable'
import { CARD_HEADING } from './cardConfig'
import { describeOrder } from './describeOrder'
import { TableScene } from './TableScene'
import './CardPreview.css'

/** Sentences longer than this get smaller type so they always fit on the card. */
const LONG_SENTENCE = 140

/** The shareable card: a heading, an auto-written sentence, the plated table, and an optional note. */
export function CardPreview({ order, note }: { order: OrderLine[]; note: string }) {
  const table = useMemo(() => buildTable(order), [order])
  const sentence = useMemo(() => describeOrder(order), [order])
  const trimmedNote = note.trim()

  return (
    <article className="card" aria-label="Your craving card">
      <header className="card__head">
        <p className="card__heading">{CARD_HEADING}</p>
        <h1 className={cx('card__sentence', sentence.length > LONG_SENTENCE && 'card__sentence--long')}>
          {sentence}
        </h1>
      </header>

      <div className="card__scene">
        <TableScene table={table} label={sentence} />
      </div>

      {trimmedNote && <p className="card__note">{`“${trimmedNote}”`}</p>}
    </article>
  )
}
