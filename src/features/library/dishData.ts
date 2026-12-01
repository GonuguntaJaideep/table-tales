/**
 * What each dish IS, written by hand: a short subtitle, the diet mark, the usual allergens
 * and what it goes well with. Kept apart from foods.ts (which is about drawing and plating).
 * Rules for these fields are in docs/ROADMAP.md and are enforced by dishData.test.ts.
 */

/** Green dot = veg, brown dot = non-veg, plus egg (veg but with egg) and vegan. */
export type Diet = 'veg' | 'egg' | 'non-veg' | 'vegan'

export const ALLERGENS = ['gluten', 'milk', 'egg', 'peanut', 'tree-nut', 'soy', 'fish', 'shellfish', 'sesame', 'mustard'] as const
export type Allergen = (typeof ALLERGENS)[number]

export const DIET_LABEL: Record<Diet, string> = { veg: 'Vegetarian', egg: 'Contains egg', 'non-veg': 'Non-vegetarian', vegan: 'Vegan' }
export const ALLERGEN_LABEL: Record<Allergen, string> = {
  gluten: 'Gluten', milk: 'Milk', egg: 'Egg', peanut: 'Peanut', 'tree-nut': 'Tree nut', soy: 'Soy',
  fish: 'Fish', shellfish: 'Shellfish', sesame: 'Sesame', mustard: 'Mustard',
}

export type Pairing = { id: string; why: string }
export type DishInfo = {
  /** The kind of dish: main ingredient, style or twist. 28 characters at most, never repeats a title word. */
  subtitle: string
  diet: Diet
  /** What the dish typically contains. Recipes vary, so the UI says "typically". */
  allergens: Allergen[]
  alcohol?: boolean
  /** Dishes that go well with this one, each with a short reason. */
  bestWith?: Pairing[]
}

const d = (subtitle: string, diet: Diet, allergens: Allergen[], bestWith?: Pairing[], alcohol?: boolean): DishInfo =>
  ({ subtitle, diet, allergens, ...(bestWith && { bestWith }), ...(alcohol && { alcohol }) })
const p = (id: string, why: string): Pairing => ({ id, why })

export const DISH_DATA: Record<string, DishInfo> = {
  // Mains
  spaghetti: d('Slow-cooked beef ragù', 'non-veg', ['gluten'], [p('wine', 'A rich red for a rich sauce'), p('salad', 'Something fresh alongside')]),
  steak: d('Charred ribeye', 'non-veg', [], [p('fries', 'Crisp and a little sweet'), p('wine', 'Red wine and red meat')]),
  'roast-chicken': d('Crisp-skin drumstick', 'non-veg', [], [p('corn', 'A sweet, buttery side'), p('beer', 'Cold and easy')]),
  curry: d('Red, with chicken', 'non-veg', ['shellfish'], [p('rice-bowl', 'Soaks up the gravy'), p('tea', 'Calms the heat')]),
  stew: d('Mushroom & herb', 'veg', [], [p('croissant', 'For mopping the bowl')]),
  paella: d('Seafood & saffron rice', 'non-veg', ['fish', 'shellfish'], [p('wine', 'Crisp white wine')]),
  salad: d('Avocado & tomato', 'vegan', [], [p('fish', 'Light with light')]),
  fish: d('Lemon-charred salmon', 'non-veg', ['fish'], [p('salad', 'Fresh and clean'), p('wine', 'A chilled white')]),

  // Fast food
  pizza: d('Margherita & basil', 'veg', ['gluten', 'milk'], [p('cola', 'The classic pairing'), p('beer', 'Cold and crisp')]),
  burger: d('Sesame bun, pickles', 'non-veg', ['gluten', 'sesame', 'milk'], [p('fries', 'Always'), p('cola', 'Fizz cuts the richness')]),
  fries: d('Sweet potato & ketchup', 'vegan', [], [p('burger', 'Always'), p('cola', 'Salty meets fizzy')]),
  'hot-dog': d('Mustard & onions', 'non-veg', ['gluten', 'mustard'], [p('cola', 'Ball-game classic'), p('beer', 'Cold and easy')]),
  taco: d('Spiced beef, crisp shell', 'non-veg', [], [p('beer', 'Cold and easy'), p('avocado', 'Cool and creamy')]),
  burrito: d('Chicken, rice & beans', 'non-veg', ['gluten', 'milk'], [p('avocado', 'Cool and creamy'), p('cola', 'Fizz and salt')]),
  sandwich: d('Crispy chicken, rocket', 'non-veg', ['gluten', 'egg'], [p('coffee', 'Lunch and a lift'), p('salad', 'Something green')]),
  nuggets: d('Crumb-fried chicken', 'non-veg', ['gluten', 'egg'], [p('fries', 'Dunk and crunch'), p('cola', 'Fizz and crisp')]),

  // Asian
  ramen: d('Pork & soft egg', 'non-veg', ['gluten', 'egg', 'soy'], [p('dumplings', 'Better together'), p('beer', 'Cold against the broth')]),
  sushi: d('Salmon & cucumber roll', 'non-veg', ['fish', 'soy', 'sesame'], [p('tea', 'Resets the palate'), p('rice-ball', 'More rice, more joy')]),
  dumplings: d('Chicken, chilli sauce', 'non-veg', ['gluten', 'soy'], [p('ramen', 'Better together'), p('tea', 'Warm and soothing')]),
  bento: d('Mixed rice & sides', 'non-veg', ['fish', 'soy', 'gluten', 'sesame'], [p('tea', 'Easy and warm')]),
  'rice-bowl': d('Egg-fried, with peas', 'egg', ['egg', 'soy'], [p('curry', 'Made for each other')]),
  'rice-ball': d('Salmon-filled onigiri', 'non-veg', ['fish', 'soy'], [p('tea', 'Easy and warm'), p('sushi', 'More rice, more joy')]),
  skewers: d('Charred lamb & slaw', 'non-veg', [], [p('beer', 'Smoke and malt'), p('rice-bowl', 'Plain rice to balance')]),
  'fortune-cookie': d('Crisp, vanilla-sweet', 'egg', ['gluten', 'egg'], [p('tea', 'The proper finish')]),

  // Sweet
  cake: d('Dark chocolate layers', 'egg', ['gluten', 'milk', 'egg'], [p('coffee', 'Bitter meets sweet'), p('milk', 'Cold and classic')]),
  cupcake: d('Chocolate & berry', 'egg', ['gluten', 'milk', 'egg'], [p('coffee', 'Bitter meets sweet'), p('tea', 'A small, polite treat')]),
  donut: d('Sugar-dusted, jam', 'egg', ['gluten', 'milk', 'egg'], [p('coffee', 'The morning duo'), p('milk', 'Dunk it')]),
  'ice-cream': d('Coffee & caramel', 'veg', ['milk'], [p('cookie', 'Crumble it in')]),
  'soft-serve': d('Swirl and scoops, in cones', 'veg', ['milk', 'gluten'], [p('strawberry', 'Sweet on sweet')]),
  cookie: d('Chocolate chip stack', 'egg', ['gluten', 'milk', 'egg'], [p('milk', 'Cold and classic'), p('ice-cream', 'Warm meets cold')]),
  chocolate: d('Caramel-filled bar', 'veg', ['milk', 'soy'], [p('coffee', 'Bitter meets sweet')]),
  pancakes: d('Fluffy, maple syrup', 'egg', ['gluten', 'milk', 'egg'], [p('coffee', 'The morning duo'), p('strawberry', 'Fresh and tart')]),

  // Snacks
  popcorn: d('Salted, movie-style', 'vegan', [], [p('cola', 'Cinema classic')]),
  pretzel: d('Salted, soft-baked', 'vegan', ['gluten'], [p('beer', 'Born for it')]),
  croissant: d('Buttery & flaky', 'veg', ['gluten', 'milk'], [p('coffee', 'The morning duo')]),
  cheese: d('Swiss, with holes', 'veg', ['milk'], [p('wine', 'Sharp meets smooth'), p('grapes', 'Sweet against salty')]),
  chips: d('Salted, thin-sliced', 'vegan', [], [p('cola', 'Salty meets fizzy')]),
  peanuts: d('Roasted, shelled', 'vegan', ['peanut'], [p('beer', 'Bar-snack classic')]),
  bagel: d('Chewy, toasted', 'vegan', ['gluten'], [p('egg', 'Breakfast, sorted'), p('coffee', 'The morning duo')]),
  egg: d('Sunny side up', 'egg', ['egg'], [p('bagel', 'Breakfast, sorted'), p('coffee', 'The morning duo')]),

  // Fresh
  strawberry: d('Ripe & sweet', 'vegan', [], [p('soft-serve', 'Sweet on sweet')]),
  watermelon: d('Chilled slices', 'vegan', [], [p('mango', 'Summer on a plate')]),
  mango: d('Ripe, cubed', 'vegan', [], [p('watermelon', 'Summer on a plate')]),
  avocado: d('Halved & ripe', 'vegan', [], [p('egg', 'Perfect topping'), p('taco', 'Cool and creamy')]),
  grapes: d('Dark & seedless', 'vegan', [], [p('cheese', 'Sweet against salty')]),
  corn: d('Golden cob', 'vegan', [], [p('roast-chicken', 'A sweet, buttery side')]),
  tomato: d('On the vine', 'vegan', [], [p('salad', 'Fresh and clean')]),
  peach: d('Juicy & sun-ripened', 'vegan', [], [p('ice-cream', 'Fruit meets cream')]),

  // Drinks
  coffee: d('Creamy latte', 'veg', ['milk'], [p('croissant', 'The morning duo'), p('cake', 'Bitter meets sweet')]),
  boba: d('Brown sugar pearls', 'veg', ['milk'], [p('nuggets', 'Fun with fun')]),
  cola: d('Chilled glass bottle', 'vegan', [], [p('pizza', 'The classic pairing'), p('burger', 'Fizz cuts the richness')]),
  beer: d('Dark, malty ale', 'vegan', ['gluten'], [p('pretzel', 'Born for it'), p('skewers', 'Smoke and malt')], true),
  wine: d('Red & white', 'vegan', [], [p('cheese', 'Sharp meets smooth'), p('steak', 'Red wine and red meat')], true),
  cocktail: d('Citrus on ice', 'vegan', [], undefined, true),
  milk: d('Cold, from the bottle', 'veg', ['milk'], [p('cookie', 'Cold and classic')]),
  tea: d('Milky masala chai', 'veg', ['milk'], [p('croissant', 'Tea-time treat')]),
}
