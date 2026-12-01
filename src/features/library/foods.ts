/**
 * The craving library: every food and drink a person can pick.
 *
 * Each food says WHAT it is (name, category), HOW it is drawn (art) and
 * WHERE it is served (vessel). The plating logic reads only the vessel fields,
 * so changing the art never affects how the table is laid out.
 *
 * To add an item, add a line below using plate(), bowl() or drink().
 */

import { DISH_DATA, type DishInfo } from './dishData'

export const CATEGORIES = ['Mains', 'Fast food', 'Asian', 'Sweet', 'Snacks', 'Fresh', 'Drinks'] as const
export type Category = (typeof CATEGORIES)[number]

/** How a food is drawn. Emoji are for prototyping; swap in `image` entries later. */
export type FoodArt = { kind: 'emoji'; emoji: string } | { kind: 'image'; src: string }

export type DrinkStyle = 'mug' | 'tall' | 'pint' | 'wine' | 'cocktail' | 'glass'

type FoodBase = {
  id: string
  name: string
  category: Category
  art: FoodArt
  /** True when the artwork already contains its own bowl/cup (many emoji do),
      so the renderer should not draw a second vessel around it. */
  builtInVessel?: boolean
}

export type PlateFood = FoodBase & {
  vessel: 'plate'
  /** Hearty foods take up two portions of plate space instead of one. */
  hearty?: boolean
}
export type BowlFood = FoodBase & { vessel: 'bowl' }
export type DrinkFood = FoodBase & { vessel: 'drink'; drinkStyle: DrinkStyle; /** Colour of the liquid when the drink is drawn. */ liquid: string }

export type PlainFood = PlateFood | BowlFood | DrinkFood

/** A food as the app uses it: how it is drawn and plated, plus what it is (see dishData.ts). */
export type Food = PlainFood & DishInfo

type Options = { hearty?: boolean; builtInVessel?: boolean }

// Cut-out photos live in ./images/<food-id>.webp (made by scripts/food-images/fetch.py).
// A food uses its photo when one exists and falls back to its emoji otherwise.
const IMAGES = import.meta.glob('./images/*.webp', { eager: true, import: 'default' }) as Record<string, string>
const artFor = (id: string, e: string): FoodArt => {
  const src = IMAGES[`./images/${id}.webp`]
  return src ? { kind: 'image', src } : { kind: 'emoji', emoji: e }
}

const plate = (id: string, name: string, e: string, category: Category, opts: Options = {}): PlainFood => ({
  id, name, category, art: artFor(id, e), vessel: 'plate', ...opts,
})
const bowl = (id: string, name: string, e: string, category: Category, opts: Options = {}): PlainFood => ({
  id, name, category, art: artFor(id, e), vessel: 'bowl', builtInVessel: opts.builtInVessel,
})
const drink = (id: string, name: string, e: string, drinkStyle: DrinkStyle, liquid: string): PlainFood => ({
  id, name, category: 'Drinks', art: artFor(id, e), vessel: 'drink', drinkStyle, liquid, builtInVessel: true,
})

const BASE_FOODS: PlainFood[] = [
  // Mains
  plate('spaghetti', 'Spaghetti', '🍝', 'Mains', { hearty: true, builtInVessel: true }),
  plate('steak', 'Steak', '🥩', 'Mains', { hearty: true }),
  plate('roast-chicken', 'Roast chicken', '🍗', 'Mains', { hearty: true }),
  bowl('curry', 'Curry', '🍛', 'Mains', { builtInVessel: true }),
  bowl('stew', 'Stew', '🍲', 'Mains', { builtInVessel: true }),
  plate('paella', 'Paella', '🥘', 'Mains', { hearty: true, builtInVessel: true }),
  bowl('salad', 'Salad', '🥗', 'Mains', { builtInVessel: true }),
  plate('fish', 'Grilled fish', '🐟', 'Mains', { hearty: true }),

  // Fast food
  plate('pizza', 'Pizza', '🍕', 'Fast food', { hearty: true }),
  plate('burger', 'Burger', '🍔', 'Fast food', { hearty: true }),
  plate('fries', 'Fries', '🍟', 'Fast food', { builtInVessel: true }),
  plate('hot-dog', 'Hot dog', '🌭', 'Fast food'),
  plate('taco', 'Taco', '🌮', 'Fast food'),
  plate('burrito', 'Burrito', '🌯', 'Fast food'),
  plate('sandwich', 'Sandwich', '🥪', 'Fast food'),
  plate('nuggets', 'Nuggets', '🍗', 'Fast food'),

  // Asian
  bowl('ramen', 'Ramen', '🍜', 'Asian', { builtInVessel: true }),
  plate('sushi', 'Sushi', '🍣', 'Asian'),
  plate('dumplings', 'Momos', '🥟', 'Asian', { builtInVessel: true }),
  plate('bento', 'Bento box', '🍱', 'Asian', { hearty: true, builtInVessel: true }),
  bowl('rice-bowl', 'Rice bowl', '🍚', 'Asian', { builtInVessel: true }),
  plate('rice-ball', 'Rice ball', '🍙', 'Asian'),
  plate('skewers', 'Skewers', '🍢', 'Asian', { builtInVessel: true }),
  plate('fortune-cookie', 'Fortune cookie', '🥠', 'Asian'),

  // Sweet
  plate('cake', 'Cake', '🍰', 'Sweet'),
  plate('cupcake', 'Cupcake', '🧁', 'Sweet'),
  plate('donut', 'Donut', '🍩', 'Sweet'),
  bowl('ice-cream', 'Ice cream', '🍨', 'Sweet', { builtInVessel: true }),
  bowl('soft-serve', 'Soft serve', '🍦', 'Sweet', { builtInVessel: true }),
  plate('cookie', 'Cookie', '🍪', 'Sweet'),
  plate('chocolate', 'Chocolate', '🍫', 'Sweet'),
  plate('pancakes', 'Pancakes', '🥞', 'Sweet', { hearty: true, builtInVessel: true }),

  // Snacks
  bowl('popcorn', 'Popcorn', '🍿', 'Snacks', { builtInVessel: true }),
  plate('pretzel', 'Pretzel', '🥨', 'Snacks'),
  plate('croissant', 'Croissant', '🥐', 'Snacks'),
  plate('cheese', 'Cheese', '🧀', 'Snacks'),
  bowl('chips', 'Chips', '🥔', 'Snacks'),
  bowl('peanuts', 'Peanuts', '🥜', 'Snacks'),
  plate('bagel', 'Bagel', '🥯', 'Snacks'),
  plate('egg', 'Fried egg', '🍳', 'Snacks', { builtInVessel: true }),

  // Fresh
  bowl('strawberry', 'Strawberries', '🍓', 'Fresh'),
  plate('watermelon', 'Watermelon', '🍉', 'Fresh'),
  plate('mango', 'Mango', '🥭', 'Fresh'),
  plate('avocado', 'Avocado', '🥑', 'Fresh'),
  bowl('grapes', 'Grapes', '🍇', 'Fresh'),
  plate('corn', 'Corn', '🌽', 'Fresh'),
  plate('tomato', 'Tomato', '🍅', 'Fresh'),
  plate('peach', 'Peach', '🍑', 'Fresh'),

  // Drinks (each drink gets its own vessel, shaped by drinkStyle)
  drink('coffee', 'Coffee', '☕', 'mug', '#4a2c1a'),
  drink('boba', 'Bubble tea', '🧋', 'tall', '#d9b38c'),
  drink('cola', 'Soda', '🥤', 'tall', '#3b1d14'),
  drink('beer', 'Beer', '🍺', 'pint', '#e8a317'),
  drink('wine', 'Wine', '🍷', 'wine', '#7b1e3a'),
  drink('cocktail', 'Cocktail', '🍹', 'cocktail', '#ff7a59'),
  drink('milk', 'Milk', '🥛', 'glass', '#fffaf0'),
  drink('tea', 'Tea', '🍵', 'mug', '#c98a3b'),
]

export const FOODS: Food[] = BASE_FOODS.map((f) => {
  const info = DISH_DATA[f.id]
  if (!info) throw new Error('No dish data for ' + f.id + ' in dishData.ts')
  return { ...f, ...info }
})

export const FOODS_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]))
