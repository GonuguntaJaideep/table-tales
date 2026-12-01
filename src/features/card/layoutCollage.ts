/**
 * Works out where every food sits in the card's collage, as plain numbers.
 * No drawing happens here, so the rules can be tested and the same numbers are
 * used on screen and in the exported image.
 *
 * Every photo was shot from a different angle, so the collage does not try to
 * look like one real table. It is a loose pile: the biggest food in the middle,
 * the others around it, a little overlap, a little tilt. The pile is then scaled
 * to fill the card area. The same order always gives the same collage.
 */

export const SCENE = { width: 800, height: 800 }

const PAD = 16 // empty margin kept around the pile
const MAX_BOX = 500 // a lone food never grows past this
const OVERLAP = 0.84 // dishes stop being pushed apart at 84% of touching distance: a small, deliberate overlap

/** What the layout needs to know about one food. */
export type CollageInput = {
  /** 1 = a main dish; smaller numbers (a drink) are drawn smaller. */
  weight: number
  /** Width / height of the visible food. */
  aspect: number
  /** Share of its square image the food covers (a thin roll covers little, a round pizza a lot). */
  area: number
}

/** One food, placed. `size` is the side of its square image box; `rotation` is in degrees. */
export type Piece = { index: number; cx: number; cy: number; size: number; rotation: number }

/** A small, repeatable random number generator, so the same order always looks the same. */
function seededRandom(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Visible width and height of a food inside its square box, as fractions of the box. */
function visible(aspect: number) {
  return aspect >= 1 ? { w: 0.92, h: 0.92 / aspect } : { w: 0.92 * aspect, h: 0.92 }
}

/** Space a rotated food takes up, as half-width and half-height. */
function halfExtent(size: number, aspect: number, rotation: number) {
  const v = visible(aspect)
  const rad = (rotation * Math.PI) / 180
  const c = Math.abs(Math.cos(rad))
  const s = Math.abs(Math.sin(rad))
  const hw = (size * v.w) / 2
  const hh = (size * v.h) / 2
  return { x: hw * c + hh * s, y: hw * s + hh * c }
}

export function layoutCollage(inputs: CollageInput[]): Piece[] {
  const n = inputs.length
  if (n === 0) return []

  const random = seededRandom(n * 7919 + Math.round(inputs.reduce((sum, i) => sum + i.area * 1000 + i.weight * 100, 0)))

  // Relative size: a food that covers little of its image is drawn bigger so it still looks as large as the rest.
  const sizes = inputs.map((i) => i.weight * Math.min(1.35, Math.max(0.75, Math.sqrt(0.42 / i.area))))
  // Radius of a circle that stands in for the food while pushing neighbours apart.
  const radii = inputs.map((input, i) => {
    const v = visible(input.aspect)
    return sizes[i] * 0.5 * (0.6 * Math.max(v.w, v.h) + 0.4 * Math.sqrt(v.w * v.h)) * 1.05
  })

  // Biggest first: it takes the middle. The rest spiral outwards.
  const byRank = inputs.map((_, i) => i).sort((a, b) => sizes[b] - sizes[a] || a - b)
  const meanRadius = radii.reduce((a, b) => a + b, 0) / n
  const startAngle = random() * Math.PI * 2
  const pos = new Map<number, { x: number; y: number }>()
  byRank.forEach((index, rank) => {
    const angle = startAngle + rank * 2.39996 // the "golden angle": spreads things evenly without lines
    const dist = rank === 0 ? 0 : meanRadius * 1.5 * Math.sqrt(rank)
    pos.set(index, { x: Math.cos(angle) * dist * 1.1, y: Math.sin(angle) * dist })
  })

  // Push overlapping foods apart until they only overlap a little; a gentle pull keeps the pile together.
  for (let step = 0; step < 160; step++) {
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        const pa = pos.get(a)!
        const pb = pos.get(b)!
        const dx = pb.x - pa.x
        const dy = pb.y - pa.y
        const dist = Math.hypot(dx, dy) || 0.001
        const min = (radii[a] + radii[b]) * OVERLAP
        if (dist < min) {
          const push = (min - dist) / 2
          pa.x -= (dx / dist) * push
          pa.y -= (dy / dist) * push
          pb.x += (dx / dist) * push
          pb.y += (dy / dist) * push
        }
      }
    }
    for (const p of pos.values()) {
      p.x *= 0.98
      p.y *= 0.98
    }
  }

  // Tilt: the main dish barely, the others more, alternating left and right.
  let flip = random() < 0.5 ? 1 : -1
  const rotations = inputs.map((input) => {
    if (n === 1) return 0
    const tall = input.aspect < 0.7
    const amount = tall ? 3 + random() * 4 : 5 + random() * 8
    flip = -flip
    return flip * amount
  })
  rotations[byRank[0]] = (rotations[byRank[0]] / Math.abs(rotations[byRank[0]] || 1)) * (2 + random() * 3)

  // Scale and centre the whole pile so it fills the card area.
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (let i = 0; i < n; i++) {
    const p = pos.get(i)!
    const e = halfExtent(sizes[i], inputs[i].aspect, rotations[i])
    minX = Math.min(minX, p.x - e.x)
    maxX = Math.max(maxX, p.x + e.x)
    minY = Math.min(minY, p.y - e.y)
    maxY = Math.max(maxY, p.y + e.y)
  }
  const bigBox = Math.max(...sizes)
  const scale = Math.min(
    (SCENE.width - 2 * PAD) / (maxX - minX),
    (SCENE.height - 2 * PAD) / (maxY - minY),
    MAX_BOX / bigBox,
  )
  const midX = (minX + maxX) / 2
  const midY = (minY + maxY) / 2

  // Draw order: big first, small last, so small foods sit in front of big ones.
  return byRank.map((index) => {
    const p = pos.get(index)!
    return {
      index,
      cx: SCENE.width / 2 + (p.x - midX) * scale,
      cy: SCENE.height / 2 + (p.y - midY) * scale,
      size: sizes[index] * scale,
      rotation: rotations[index],
    }
  })
}

/** Used by tests and the renderer to know how much room a placed food really takes. */
export function pieceExtent(piece: Piece, aspect: number) {
  return halfExtent(piece.size, aspect, piece.rotation)
}
