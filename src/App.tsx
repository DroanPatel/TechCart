import { createContext, useContext, useEffect, useRef, useState } from 'react'
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router'
import Chip from '@mui/material/Chip'
import Rating from '@mui/material/Rating'
import Snackbar from '@mui/material/Snackbar'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import AuthPage from './AuthPage'
import CartPage from './CartPage'
import ProfilePage from './ProfilePage'
import ReviewPage from './ReviewPage'
import { accessories, money } from './catalog'
import type { Product } from './catalog'
import {
  addToCart,
  fetchProducts,
  signOut,
  useAppDispatch,
  useAppSelector,
} from './Store'

const shopCategories = [
  { id: 'laptops', label: 'Laptops', matches: ['laptops'] },
  {
    id: 'mobile',
    label: 'Mobile & Tablets',
    matches: ['smartphones', 'tablets', 'mobile-accessories'],
  },
  { id: 'audio', label: 'Audio', matches: ['Audio'] },
  {
    id: 'desk',
    label: 'Desk Accessories',
    matches: ['Keyboards', 'Mice', 'Desk Accessories'],
  },
]

const categoryLabels: Record<string, string> = {
  laptops: 'Laptops',
  smartphones: 'Smartphones',
  tablets: 'Tablets',
  'mobile-accessories': 'Mobile Accessories',
}

const FEATURED_CARD_COUNT = 4
const FEATURED_INTERVAL_MS = 5000

const CartNoticeContext = createContext<(message: string) => void>(() => {})

function ImageTile({ tile, label }: { tile: number; label: string }) {
  const column = tile % 3
  const row = Math.floor(tile / 3)

  return (
    <div
      className="image-tile"
      role="img"
      aria-label={label}
      style={{ backgroundPosition: `${column * 50}% ${row * 50}%` }}
    />
  )
}

function ProductImage({ product }: { product: Product }) {
  if ('tile' in product.image) {
    return <ImageTile tile={product.image.tile} label={product.name} />
  }

  return (
    <img
      className="product-image"
      src={product.image.url}
      alt={product.name}
      loading="lazy"
    />
  )
}

function ProductRating({ rating }: { rating?: number }) {
  if (rating === undefined || !Number.isFinite(rating)) return null

  return (
    <div className="product-rating">
      <Rating
        value={rating}
        precision={0.1}
        size="small"
        readOnly
        getLabelText={value => `${value.toFixed(1)} out of 5 stars`}
      />
      <span className="muted" aria-hidden="true">
        {rating.toFixed(1)} / 5
      </span>
    </div>
  )
}

function AddToCart({ product }: { product: Product }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const showNotice = useContext(CartNoticeContext)
  const user = useAppSelector(state => state.auth.user)
  const quantity = useAppSelector(
    state => state.cart.find(item => item.product.id === product.id)?.quantity ?? 0,
  )

  function handleAdd() {
    if (!user) {
      navigate('/login')
      return
    }

    if (dispatch(addToCart(product)) === 'added') {
      showNotice(`${product.name} added to your cart`)
    }
  }

  let buttonLabel = user ? 'Add to cart' : 'Sign in'

  if (product.stock === 0) {
    buttonLabel = 'Out of stock'
  } else if (quantity >= product.stock) {
    buttonLabel = 'Stock limit reached'
  }

  return (
    <>
      <button
        className="button"
        type="button"
        disabled={quantity >= product.stock}
        onClick={handleAdd}
      >
        {buttonLabel}
      </button>

      {quantity > 0 && <p aria-live="polite">{quantity} in your cart</p>}
    </>
  )
}

function ProductCard({
  product,
  animateLayout = true,
}: {
  product: Product
  animateLayout?: boolean
}) {
  const reduceMotion = useReducedMotion()
  const allReviews = useAppSelector(state => state.reviews)
  const reviews = allReviews.filter(review => review.productId === product.id)
  const reviewCount = reviews.length
  const totalStars = reviews.reduce((total, review) => total + review.stars, 0)
  const productUrl = `/products/${product.id}`

  return (
    <motion.article
      className="product-card"
      layout={animateLayout && !reduceMotion ? 'position' : false}
      transition={{ duration: 0.2 }}
    >
      <Link to={productUrl} aria-label={`View ${product.name}`}>
        <ProductImage product={product} />
      </Link>

      <div className="card-body">
        <p className="muted">
          {categoryLabels[product.category] ?? product.category}
        </p>
        <h3><Link to={productUrl}>{product.name}</Link></h3>
        <strong className="price">{money(product.priceCents)}</strong>

        {reviewCount > 0 ? (
          <div className="catalog-rating">
            <ProductRating rating={totalStars / reviewCount} />
            <span className="muted">
              {reviewCount} TechCart {reviewCount === 1 ? 'review' : 'reviews'}
            </span>
          </div>
        ) : product.rating !== undefined ? (
          <div className="catalog-rating">
            <ProductRating rating={product.rating} />
            <span className="muted">Catalog rating</span>
          </div>
        ) : (
          <p className="muted">No customer reviews yet</p>
        )}

        <AddToCart product={product} />
      </div>
    </motion.article>
  )
}

function useCatalog() {
  const { items, status } = useAppSelector(state => state.products)

  return { products: [...accessories, ...items], status }
}

function FeaturedProductCarousel({ products }: { products: Product[] }) {
  const [startIndex, setStartIndex] = useState(0)
  const [focusInside, setFocusInside] = useState(false)
  const reduceMotion = useReducedMotion()

  const count = products.length
  const canRotate = count > FEATURED_CARD_COUNT
  const shouldAutoplay = canRotate && !focusInside && !reduceMotion

  useEffect(() => {
    if (!shouldAutoplay) return

    const timer = window.setTimeout(() => {
      setStartIndex(index => (index + 1) % count)
    }, FEATURED_INTERVAL_MS)

    return () => window.clearTimeout(timer)
  }, [count, shouldAutoplay, startIndex])

  if (count === 0) return null

  const visibleProducts = Array.from(
    { length: Math.min(FEATURED_CARD_COUNT, count) },
    (_, offset) => products[(startIndex + offset) % count],
  )

  function move(direction: -1 | 1) {
    setStartIndex(index => (index + direction + count) % count)
  }

  return (
    <div
      className={canRotate ? 'featured-carousel has-arrows' : 'featured-carousel'}
      role="region"
      aria-label="Featured product carousel"
      onFocus={() => setFocusInside(true)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocusInside(false)
        }
      }}
    >
      {canRotate && (
        <button
          className="carousel-arrow"
          type="button"
          aria-label="Previous featured product"
          onClick={() => move(-1)}
        >
          <span aria-hidden="true">‹</span>
        </button>
      )}

      <div className="product-grid featured-rotation">
        <AnimatePresence initial={false} mode="popLayout">
          {visibleProducts.map(product => (
            <motion.div
              className="featured-slide"
              key={product.id}
              layout={reduceMotion ? false : 'position'}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, pointerEvents: 'none' }
              }
              transition={{ duration: reduceMotion ? 0 : 0.28 }}
            >
              <ProductCard product={product} animateLayout={false} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {canRotate && (
        <button
          className="carousel-arrow"
          type="button"
          aria-label="Next featured product"
          onClick={() => move(1)}
        >
          <span aria-hidden="true">›</span>
        </button>
      )}
    </div>
  )
}

function HomePage() {
  const apiProducts = useAppSelector(state => state.products.items)
  const laptop = apiProducts.find(product => product.category === 'laptops')
  const featured = laptop
    ? [laptop, ...accessories.slice(0, 3)]
    : accessories.slice(0, FEATURED_CARD_COUNT)

  const featuredIds = new Set(featured.map(product => product.id))
  const rotationPool = [
    ...featured,
    ...[...accessories, ...apiProducts].filter(
      product => !featuredIds.has(product.id),
    ),
  ]

  return (
    <>
      <section className="hero" aria-labelledby="hero-heading">
        <div>
          <h1 id="hero-heading">Upgrade your everyday setup with TechCart.</h1>
          <p>Discover Laptops, audio, and accessories for your desk.</p>
          <Link className="button button-light" to="/shop">Shop all products</Link>
        </div>
        <ImageTile tile={8} label="Modern desk setup" />
      </section>

      <section className="catalog" aria-labelledby="categories-heading">
        <h2 id="categories-heading">Shop by category</h2>

        <div className="category-grid">
          {shopCategories.map(category => (
            <Link
              className="panel category-tile"
              key={category.id}
              to={`/shop?category=${category.id}`}
            >
              {category.label}
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="catalog" aria-labelledby="featured-heading">
        <div className="catalog-heading">
          <h2 id="featured-heading">Featured products</h2>
          <Link className="text-link" to="/shop">View all products</Link>
        </div>

        <FeaturedProductCarousel products={rotationPool} />
      </section>
    </>
  )
}

function ShopPage() {
  const { products, status } = useCatalog()
  const dispatch = useAppDispatch()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('featured')
  const searchInput = useRef<HTMLInputElement>(null)

  const category = shopCategories.find(item => item.id === params.get('category'))
  const query = search.trim().toLowerCase()
  const isLoading = status === 'idle' || status === 'loading'

  const matches = products.filter(product => {
    const matchesCategory = !category || category.matches.includes(product.category)
    const categoryLabel = categoryLabels[product.category] ?? product.category
    const searchable = `${product.name} ${categoryLabel}`.toLowerCase()

    return matchesCategory && searchable.includes(query)
  })

  if (sort === 'price-low') {
    matches.sort((a, b) => a.priceCents - b.priceCents)
  } else if (sort === 'price-high') {
    matches.sort((a, b) => b.priceCents - a.priceCents)
  }

  function changeCategory(value: string) {
    const next = new URLSearchParams(params)

    if (value) next.set('category', value)
    else next.delete('category')

    setParams(next)
  }

  function clearSearch() {
    setSearch('')
    searchInput.current?.focus()
  }

  return (
    <section className="shop-page" aria-labelledby="shop-heading">
      <h1 id="shop-heading">{category?.label ?? 'Shop all products'}</h1>

      <div className="shop-controls">
        <label>
          Search products
          <input
            ref={searchInput}
            type="search"
            placeholder="Search by product or category"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </label>

        <label>
          Category
          <select
            value={category?.id ?? ''}
            onChange={event => changeCategory(event.target.value)}
          >
            <option value="">All categories</option>
            {shopCategories.map(item => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </label>

        <label>
          Sort by
          <select value={sort} onChange={event => setSort(event.target.value)}>
            <option value="featured">Featured</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>

        {search && (
          <button
            className="button button-secondary"
            type="button"
            onClick={clearSearch}
          >
            Clear search
          </button>
        )}
      </div>

      {isLoading && <p className="muted" role="status">Loading online products…</p>}

      {status === 'failed' && (
        <div className="api-message">
          <p role="alert">
            Could not load online products. Local accessories are available.
          </p>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => void dispatch(fetchProducts())}
          >
            Try again
          </button>
        </div>
      )}

      {matches.length > 0 ? (
        <>
          <p className="results muted" role="status">
            {matches.length} {matches.length === 1 ? 'product' : 'products'}
          </p>
          <div className="product-grid">
            {matches.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      ) : status === 'succeeded' ? (
        <p className="panel" role="status">No products match these filters.</p>
      ) : null}
    </section>
  )
}

function ProductReviews({ productId }: { productId: string }) {
  const allReviews = useAppSelector(state => state.reviews)
  const user = useAppSelector(state => state.auth.user)
  const reviews = allReviews.filter(review => review.productId === productId)
  const hasReview = reviews.some(review => review.authorEmail === user?.email)

  return (
    <section className="catalog" aria-labelledby="reviews-heading">
      <div className="catalog-heading">
        <h2 id="reviews-heading">TechCart customer reviews</h2>
        <Link className="button" to={`/products/${productId}/review`}>
          {hasReview ? 'Edit your review' : 'Write a review'}
        </Link>
      </div>

      {reviews.length === 0 ? (
        <p className="muted">No TechCart reviews yet.</p>
      ) : (
        <ul className="review-list">
          {reviews.map(review => (
            <li className="panel" key={review.authorEmail}>
              <strong>{review.authorName}</strong>
              <ProductRating rating={review.stars} />
              <p>{review.comment}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ProductPage() {
  const { id } = useParams()
  const { products, status } = useCatalog()
  const dispatch = useAppDispatch()
  const product = products.find(item => item.id === id)
  const waitingForProduct = status === 'idle' || status === 'loading'

  return (
    <section className="product-page" aria-labelledby="product-heading">
      <Link className="text-link" to="/shop">← Back to shop</Link>

      {product ? (
        <>
          <div className="panel product-detail">
            <ProductImage product={product} />

            <div className="product-detail-copy">
              <p className="muted">
                {categoryLabels[product.category] ?? product.category}
              </p>
              <h1 id="product-heading">{product.name}</h1>
              <strong className="price">{money(product.priceCents)}</strong>

              {product.rating !== undefined && (
                <div className="catalog-rating">
                  <span className="muted">Catalog rating</span>
                  <ProductRating rating={product.rating} />
                </div>
              )}

              <Chip
                label={product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                color={product.stock > 0 ? 'success' : 'default'}
                size="small"
                variant="outlined"
              />

              <AddToCart product={product} />
            </div>
          </div>

          <ProductReviews productId={product.id} />
        </>
      ) : (
        <div className="panel product-detail-message">
          <h1 id="product-heading">Product details</h1>

          {waitingForProduct ? (
            <p role="status">Loading product…</p>
          ) : status === 'failed' ? (
            <div className="api-message">
              <p role="alert">Could not load this product.</p>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => void dispatch(fetchProducts())}
              >
                Try again
              </button>
            </div>
          ) : (
            <p>Product not found.</p>
          )}
        </div>
      )}
    </section>
  )
}

export default function App() {
  const user = useAppSelector(state => state.auth.user)
  const cartCount = useAppSelector(state =>
    state.cart.reduce((total, item) => total + item.quantity, 0),
  )
  const [notice, setNotice] = useState({ id: 0, message: '', open: false })
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  useEffect(() => {
    void dispatch(fetchProducts())
  }, [dispatch])

  function showCartNotice(message: string) {
    setNotice(previous => ({
      id: previous.id + 1,
      message,
      open: true,
    }))
  }

  function closeCartNotice() {
    setNotice(previous => ({ ...previous, open: false }))
  }

  function handleSignOut() {
    dispatch(signOut())
    closeCartNotice()
    navigate('/', { replace: true })
  }

  return (
    <div className="app">
      <header className="site-header">
        <div className="shell header-content">
          <Link className="brand" to="/">Tech<span>Cart</span></Link>

          <nav className="nav-actions" aria-label="Main navigation">
            <Link to="/shop">Shop</Link>

            {user ? (
              <>
                <span>Hi, {user.name}</span>
                <Link to="/profile">My profile</Link>
                <Link to="/cart">Cart ({cartCount})</Link>
                <button
                  className="button button-light"
                  type="button"
                  onClick={handleSignOut}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Sign in</Link>
                <Link className="button button-light" to="/signup">
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="shell main-content">
        <CartNoticeContext.Provider value={showCartNotice}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/products/:id" element={<ProductPage />} />
            <Route path="/products/:id/review" element={<ReviewPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/login" element={<AuthPage key="login" mode="login" />} />
            <Route path="/signup" element={<AuthPage key="signup" mode="signup" />} />
            <Route
              path="/cart"
              element={
                user ? <CartPage /> : <Navigate to="/login?next=%2Fcart" replace />
              }
            />
            <Route
              path="*"
              element={
                <section className="panel">
                  <h1>Page not found</h1>
                  <Link className="text-link" to="/">Return to TechCart</Link>
                </section>
              }
            />
          </Routes>
        </CartNoticeContext.Provider>
      </main>

      <Snackbar
        key={notice.id}
        open={notice.open}
        message={notice.message}
        autoHideDuration={2200}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') closeCartNotice()
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />

      <footer className="site-footer">
        <div className="shell footer-content">
          <span>TechCart · Laptops &amp; desk accessories</span>
          <nav aria-label="Footer navigation">
            <Link to="/shop">Shop</Link>
            {user && <Link to="/profile">My profile</Link>}
          </nav>
        </div>
      </footer>
    </div>
  )
}