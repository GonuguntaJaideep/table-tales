import type { OwnPhoto } from '../../lib/prepareOwnPhoto'
import type { FoodArt } from '../library/foods'
import type { Table } from '../plating/buildTable'
import { collageItems } from './collageItems'
import { layoutCollage, SCENE } from './layoutCollage'
import './CollageScene.css'

/** Draws one food's art centred on (0, 0). The only place in the scene that knows emoji from images. */
function SvgFoodArt({ art, size }: { art: FoodArt; size: number }) {
  if (art.kind === 'image') {
    return <image href={art.src} x={-size / 2} y={-size / 2} width={size} height={size} preserveAspectRatio="xMidYMid meet" />
  }
  return (
    <text fontSize={size * 0.8} textAnchor="middle" dominantBaseline="central" y={size * 0.04}>
      {art.emoji}
    </text>
  )
}

/**
 * The card's collage: the chosen foods, loosely piled on a white background.
 * It only draws; every position, size and tilt comes from layoutCollage().
 *
 * Each food gets the same soft shadow, falling the same way. The photos were taken
 * from different angles, and a shared shadow is what makes them feel like one picture.
 * The shadow is set on a wrapper that does not rotate, so it never turns with the tilt.
 * (Colours and filters sit on the shapes themselves because the PNG export only
 * reliably carries styles written on the shape.)
 */
export function CollageScene({ table, label, ownPhotos }: { table: Table; label: string; ownPhotos?: Record<string, OwnPhoto> }) {
  const items = collageItems(table, ownPhotos)
  const pieces = layoutCollage(items.map((i) => i.input))

  return (
    <svg className="scene" viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} role="img" aria-label={label}>
      <defs>
        <filter id="collage-shadow" x="-25%" y="-20%" width="150%" height="160%">
          <feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#2b1d10" floodOpacity="0.2" />
        </filter>
      </defs>

      {pieces.map((piece, rank) => (
        <g key={`${piece.index}-${items[piece.index].foodId}`} transform={`translate(${piece.cx} ${piece.cy})`}>
          <g className="scene__pop" style={{ animationDelay: `${(rank * 70).toString()}ms` }}>
            <g filter="url(#collage-shadow)">
              <g transform={`rotate(${piece.rotation})`}>
                <SvgFoodArt art={items[piece.index].art} size={piece.size} />
              </g>
            </g>
          </g>
        </g>
      ))}
    </svg>
  )
}
