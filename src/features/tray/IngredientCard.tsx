import type { Ingredient } from '../../store/useMealStore'
import { cx } from '../../lib/classNames'
import './IngredientCard.css'

type Props = {
  ingredient: Ingredient
  onRemove: () => void
  onRetry: () => void
}

const STATUS_LABEL: Record<Ingredient['status'], string> = {
  queued: 'Waiting…',
  processing: 'Cutting out…',
  ready: '',
  error: 'Something went wrong',
}

/** A thumbnail of one food photo, showing its background-removal progress. */
export function IngredientCard({ ingredient, onRemove, onRetry }: Props) {
  const { status, progress, cutoutUrl, originalUrl, name } = ingredient
  const isReady = status === 'ready' && cutoutUrl
  const percent = Math.round(progress * 100)

  return (
    <li className="ingredient">
      <div className={cx('ingredient__frame', isReady && 'ingredient__frame--cutout')}>
        <img
          className={cx('ingredient__img', !isReady && 'ingredient__img--original')}
          src={isReady ? cutoutUrl : originalUrl}
          alt={name}
        />
        {status === 'processing' && (
          <div className="ingredient__overlay">
            <span className="ingredient__spinner" aria-hidden />
            <span>{percent > 0 ? `${percent}%` : 'Starting…'}</span>
          </div>
        )}
      </div>

      <span className="ingredient__name">{name}</span>
      {status !== 'ready' && (
        <span className={cx('ingredient__status', status === 'error' && 'ingredient__status--error')}>
          {STATUS_LABEL[status]}
          {status === 'error' && (
            <button type="button" className="ingredient__retry" onClick={onRetry}>
              Retry
            </button>
          )}
        </span>
      )}

      <button
        type="button"
        className="ingredient__remove"
        aria-label={`Remove ${name}`}
        onClick={onRemove}
      >
        ×
      </button>
    </li>
  )
}
