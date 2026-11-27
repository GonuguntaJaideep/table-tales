/**
 * The craving library: every food and drink a person can pick.
 * To add an item, add a line here. To switch from emoji to real artwork later,
 * add an optional `image` field and the UI can prefer it over `emoji`.
 */

export const CATEGORIES = ['Mains', 'Fast food', 'Asian', 'Sweet', 'Snacks', 'Fresh', 'Drinks'] as const
export type Category = (typeof CATEGORIES)[number]

export type Food = {
  id: string
  name: string
  emoji: string
  category: Category
}

export const FOODS: Food[] = [
  // Mains
  { id: 'spaghetti', name: 'Spaghetti', emoji: '🍝', category: 'Mains' },
  { id: 'steak', name: 'Steak', emoji: '🥩', category: 'Mains' },
  { id: 'roast-chicken', name: 'Roast chicken', emoji: '🍗', category: 'Mains' },
  { id: 'curry', name: 'Curry', emoji: '🍛', category: 'Mains' },
  { id: 'stew', name: 'Stew', emoji: '🍲', category: 'Mains' },
  { id: 'paella', name: 'Paella', emoji: '🥘', category: 'Mains' },
  { id: 'salad', name: 'Salad', emoji: '🥗', category: 'Mains' },
  { id: 'fish', name: 'Grilled fish', emoji: '🐟', category: 'Mains' },

  // Fast food
  { id: 'pizza', name: 'Pizza', emoji: '🍕', category: 'Fast food' },
  { id: 'burger', name: 'Burger', emoji: '🍔', category: 'Fast food' },
  { id: 'fries', name: 'Fries', emoji: '🍟', category: 'Fast food' },
  { id: 'hot-dog', name: 'Hot dog', emoji: '🌭', category: 'Fast food' },
  { id: 'taco', name: 'Taco', emoji: '🌮', category: 'Fast food' },
  { id: 'burrito', name: 'Burrito', emoji: '🌯', category: 'Fast food' },
  { id: 'sandwich', name: 'Sandwich', emoji: '🥪', category: 'Fast food' },
  { id: 'nuggets', name: 'Nuggets', emoji: '🍗', category: 'Fast food' },

  // Asian
  { id: 'ramen', name: 'Ramen', emoji: '🍜', category: 'Asian' },
  { id: 'sushi', name: 'Sushi', emoji: '🍣', category: 'Asian' },
  { id: 'dumplings', name: 'Dumplings', emoji: '🥟', category: 'Asian' },
  { id: 'bento', name: 'Bento box', emoji: '🍱', category: 'Asian' },
  { id: 'rice-bowl', name: 'Rice bowl', emoji: '🍚', category: 'Asian' },
  { id: 'rice-ball', name: 'Rice ball', emoji: '🍙', category: 'Asian' },
  { id: 'skewers', name: 'Skewers', emoji: '🍢', category: 'Asian' },
  { id: 'fortune-cookie', name: 'Fortune cookie', emoji: '🥠', category: 'Asian' },

  // Sweet
  { id: 'cake', name: 'Cake', emoji: '🍰', category: 'Sweet' },
  { id: 'cupcake', name: 'Cupcake', emoji: '🧁', category: 'Sweet' },
  { id: 'donut', name: 'Donut', emoji: '🍩', category: 'Sweet' },
  { id: 'ice-cream', name: 'Ice cream', emoji: '🍨', category: 'Sweet' },
  { id: 'soft-serve', name: 'Soft serve', emoji: '🍦', category: 'Sweet' },
  { id: 'cookie', name: 'Cookie', emoji: '🍪', category: 'Sweet' },
  { id: 'chocolate', name: 'Chocolate', emoji: '🍫', category: 'Sweet' },
  { id: 'pancakes', name: 'Pancakes', emoji: '🥞', category: 'Sweet' },

  // Snacks
  { id: 'popcorn', name: 'Popcorn', emoji: '🍿', category: 'Snacks' },
  { id: 'pretzel', name: 'Pretzel', emoji: '🥨', category: 'Snacks' },
  { id: 'croissant', name: 'Croissant', emoji: '🥐', category: 'Snacks' },
  { id: 'cheese', name: 'Cheese', emoji: '🧀', category: 'Snacks' },
  { id: 'chips', name: 'Chips', emoji: '🥔', category: 'Snacks' },
  { id: 'peanuts', name: 'Peanuts', emoji: '🥜', category: 'Snacks' },
  { id: 'bagel', name: 'Bagel', emoji: '🥯', category: 'Snacks' },
  { id: 'egg', name: 'Fried egg', emoji: '🍳', category: 'Snacks' },

  // Fresh
  { id: 'strawberry', name: 'Strawberries', emoji: '🍓', category: 'Fresh' },
  { id: 'watermelon', name: 'Watermelon', emoji: '🍉', category: 'Fresh' },
  { id: 'mango', name: 'Mango', emoji: '🥭', category: 'Fresh' },
  { id: 'avocado', name: 'Avocado', emoji: '🥑', category: 'Fresh' },
  { id: 'grapes', name: 'Grapes', emoji: '🍇', category: 'Fresh' },
  { id: 'corn', name: 'Corn', emoji: '🌽', category: 'Fresh' },
  { id: 'tomato', name: 'Tomato', emoji: '🍅', category: 'Fresh' },
  { id: 'peach', name: 'Peach', emoji: '🍑', category: 'Fresh' },

  // Drinks
  { id: 'coffee', name: 'Coffee', emoji: '☕', category: 'Drinks' },
  { id: 'boba', name: 'Bubble tea', emoji: '🧋', category: 'Drinks' },
  { id: 'cola', name: 'Soda', emoji: '🥤', category: 'Drinks' },
  { id: 'beer', name: 'Beer', emoji: '🍺', category: 'Drinks' },
  { id: 'wine', name: 'Wine', emoji: '🍷', category: 'Drinks' },
  { id: 'cocktail', name: 'Cocktail', emoji: '🍹', category: 'Drinks' },
  { id: 'milk', name: 'Milk', emoji: '🥛', category: 'Drinks' },
  { id: 'tea', name: 'Tea', emoji: '🍵', category: 'Drinks' },
]

export const FOODS_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]))
