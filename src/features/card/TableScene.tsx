import { FOODS_BY_ID, type DrinkStyle, type Food, type FoodArt } from '../library/foods'
import type { BowlPlan, DrinkPlan, PlatePlan, Table } from '../plating/buildTable'
import { layoutScene, SCENE, type Placed, type Utensil } from './layoutScene'
import './TableScene.css'

/** Draws one food's art centred on (0, 0). The only place in the scene that knows emoji from images. */
function SvgFoodArt({ art, size }: { art: FoodArt; size: number }) {
  if (art.kind === 'image') {
    return <image href={art.src} x={-size / 2} y={-size / 2} width={size} height={size} preserveAspectRatio="xMidYMid meet" />
  }
  return (
    <text fontSize={size} textAnchor="middle" dominantBaseline="central" y={size * 0.05}>
      {art.emoji}
    </text>
  )
}

/** The food items on a plate: up to three, each portion shown once. */
function plateContents(plate: PlatePlan): Food[] {
  return plate.servings.flatMap((s) => Array.from({ length: s.count }, () => FOODS_BY_ID[s.foodId]))
}

/** Where each of 1, 2 or 3 items sits on a plate (as fractions of the plate diameter) and how big it is. */
const PLATE_SLOTS: Record<number, { size: number; spots: [number, number][] }> = {
  1: { size: 0.58, spots: [[0, 0]] },
  2: { size: 0.42, spots: [[-0.2, 0], [0.2, 0]] },
  3: { size: 0.36, spots: [[0, -0.17], [-0.19, 0.13], [0.19, 0.13]] },
}

function Plate({ dish }: { dish: Placed<PlatePlan> }) {
  const { d } = dish
  const foods = plateContents(dish.item)
  const slots = PLATE_SLOTS[Math.min(foods.length, 3)]
  // If every food already comes with its own plate or box (many emoji do), don't draw a second plate.
  const onMat = foods.every((f) => f.builtInVessel)

  return (
    <>
      {onMat ? (
        <circle r={d / 2} className="scene__mat" />
      ) : (
        <>
          <circle r={d / 2} className="scene__plate" filter="url(#scene-shadow)" />
          <circle r={d * 0.37} className="scene__plate-rim" />
        </>
      )}
      {foods.map((food, i) => {
        const [x, y] = slots.spots[i]
        return (
          <g key={i} transform={`translate(${x * d} ${y * d})`}>
            <SvgFoodArt art={food.art} size={slots.size * d * (onMat ? 1.15 : 1)} />
          </g>
        )
      })}
    </>
  )
}

function Bowl({ dish }: { dish: Placed<BowlPlan> }) {
  const { d } = dish
  const food = FOODS_BY_ID[dish.item.foodId]
  const onMat = Boolean(food.builtInVessel)

  return (
    <>
      {onMat ? (
        <circle r={d / 2} className="scene__mat" />
      ) : (
        <>
          <circle r={d / 2} className="scene__plate" filter="url(#scene-shadow)" />
          <circle r={d * 0.4} className="scene__bowl-inner" />
        </>
      )}
      <SvgFoodArt art={food.art} size={d * (onMat ? 0.7 : 0.5)} />
    </>
  )
}

/** How each drink style looks from above. `body` is the rim size as a fraction of the dish. */
const DRINK_LOOK: Record<DrinkStyle, { body: number; handle?: boolean; straw?: boolean; garnish?: boolean }> = {
  mug: { body: 0.86, handle: true },
  tall: { body: 0.86, straw: true },
  pint: { body: 0.92 },
  wine: { body: 0.78 },
  cocktail: { body: 0.84, garnish: true },
  glass: { body: 0.88 },
}

function Drink({ dish }: { dish: Placed<DrinkPlan> }) {
  const food = FOODS_BY_ID[dish.item.foodId]
  if (food.vessel !== 'drink') return null
  const look = DRINK_LOOK[food.drinkStyle]
  const r = (dish.d / 2) * look.body
  const isMug = food.drinkStyle === 'mug'

  return (
    <g filter="url(#scene-shadow)">
      {look.handle && (
        <rect x={r * 0.9} y={-r * 0.3} width={r * 0.45} height={r * 0.6} rx={r * 0.22} className="scene__handle" strokeWidth={r * 0.16} />
      )}
      <circle r={r} className={isMug ? 'scene__mug' : 'scene__glass'} />
      <circle r={r * 0.8} fill={food.liquid} />
      <circle cx={-r * 0.26} cy={-r * 0.26} r={r * 0.36} className="scene__liquid-shine" />
      {look.straw && <line x1={0} y1={0} x2={r * 0.55} y2={-r * 1.05} className="scene__straw" strokeWidth={r * 0.13} />}
      {look.garnish && (
        <>
          <circle cx={r * 0.7} cy={-r * 0.7} r={r * 0.24} className="scene__garnish" />
          <circle cx={r * 0.7} cy={-r * 0.7} r={r * 0.12} className="scene__garnish-core" />
        </>
      )}
    </g>
  )
}

/** Fork, knife and spoon, drawn pointing up with the handle at the bottom. */
function UtensilShape({ u }: { u: Utensil }) {
  const { w, h } = u
  return (
    <g transform={`translate(${u.cx} ${u.cy})`} className="scene__utensil" filter="url(#scene-shadow-small)">
      {u.kind === 'fork' && (
        <>
          <rect x={-3} y={-h * 0.06} width={6} height={h * 0.56} rx={3} />
          <rect x={-w / 2} y={-h * 0.14} width={w} height={h * 0.12} rx={4} />
          {[-w / 2, -2.5, w / 2 - 5].map((x) => (
            <rect key={x} x={x} y={-h / 2} width={5} height={h * 0.4} rx={2.5} />
          ))}
        </>
      )}
      {u.kind === 'knife' && (
        <>
          <rect x={-w * 0.3} y={-h / 2} width={w * 0.6} height={h * 0.62} rx={w * 0.3} />
          <rect x={-4} y={h * 0.08} width={8} height={h * 0.42} rx={4} />
        </>
      )}
      {u.kind === 'spoon' && (
        <>
          <ellipse cx={0} cy={-h / 2 + h * 0.2} rx={w / 2} ry={h * 0.2} />
          <rect x={-3} y={-h / 2 + h * 0.34} width={6} height={h * 0.66} rx={3} />
        </>
      )}
    </g>
  )
}

/**
 * The plated table, drawn as an SVG. It only draws: all positions come from
 * layoutScene() and all contents from the table plan.
 */
export function TableScene({ table, label }: { table: Table; label: string }) {
  const layout = layoutScene(table)
  let delay = 0
  const pop = () => ({ animationDelay: `${(delay++ * 70).toString()}ms` })

  return (
    <svg
      className="scene"
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id="scene-wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c08d5f" />
          <stop offset="1" stopColor="#92623c" />
        </linearGradient>
        <pattern id="scene-grain" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(92)">
          <rect width="3" height="14" fill="rgb(255 255 255 / 0.06)" />
        </pattern>
        <filter id="scene-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#000" floodOpacity="0.3" />
        </filter>
        <filter id="scene-shadow-small" x="-50%" y="-20%" width="200%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#000" floodOpacity="0.3" />
        </filter>
      </defs>

      <rect width={SCENE.width} height={SCENE.height} rx="36" fill="url(#scene-wood)" />
      <rect width={SCENE.width} height={SCENE.height} rx="36" fill="url(#scene-grain)" />

      {layout.utensils.map((u) => (
        <UtensilShape key={`${u.kind}-${u.cx}`} u={u} />
      ))}

      {[
        ...layout.plates.map((dish, i) => ({ key: `plate-${i}`, dish, node: <Plate dish={dish} /> })),
        ...layout.bowls.map((dish, i) => ({ key: `bowl-${i}`, dish, node: <Bowl dish={dish} /> })),
        ...layout.drinks.map((dish, i) => ({ key: `drink-${i}`, dish, node: <Drink dish={dish} /> })),
      ].map(({ key, dish, node }) => (
        <g key={key} transform={`translate(${dish.cx} ${dish.cy})`}>
          <g className="scene__pop" style={pop()}>
            {node}
          </g>
        </g>
      ))}
    </svg>
  )
}
