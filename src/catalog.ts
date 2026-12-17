export type Product = {
  id: string
  name: string
  category: string
  priceCents: number
  stock: number
  rating?: number
  image: { tile: number } | { url: string }
}

export const accessories: Product[] = [
  {
    id: 'atlas-keyboard',
    name: 'Atlas Mechanical Keyboard',
    category: 'Keyboards',
    priceCents: 8999,
    stock: 8,
    image: { tile: 0 },
  },
  {
    id: 'glide-mouse',
    name: 'Glide Wireless Mouse',
    category: 'Mice',
    priceCents: 3499,
    stock: 12,
    image: { tile: 1 },
  },
  {
    id: 'echo-headphones',
    name: 'Echo Over-Ear Headphones',
    category: 'Audio',
    priceCents: 11999,
    stock: 5,
    image: { tile: 2 },
  },
  {
    id: 'lift-stand',
    name: 'Lift Aluminum Laptop Stand',
    category: 'Desk Accessories',
    priceCents: 4499,
    stock: 9,
    image: { tile: 3 },
  },
]

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

export function money(cents: number) {
  return currency.format(cents / 100)
}