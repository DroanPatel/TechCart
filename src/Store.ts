import axios from 'axios'
import { configureStore, createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { PayloadAction, ThunkAction, UnknownAction } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import { accessories } from './catalog'
import type { Product } from './catalog'

export type DemoProfile = {
  name: string
  email: string
  shippingAddress?: string
}

type AuthState = {
  profiles: DemoProfile[]
  user: DemoProfile | null
}

type CartItem = {
  product: Product
  quantity: number
}

type Review = {
  productId: string
  authorEmail: string
  authorName: string
  stars: number
  comment: string
}

type SavedSession = {
  auth: AuthState
  cart: CartItem[]
  reviews?: Review[]
}

const SESSION_KEY = 'techcart-demo-session-v1'

function readSession(): SavedSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as SavedSession) : null
  } catch {
    return null
  }
}

const savedSession = readSession()

const initialAuth: AuthState = savedSession?.auth ?? {
  profiles: [],
  user: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuth,
  reducers: {
    registerProfile(state, action: PayloadAction<DemoProfile>) {
      state.profiles.push(action.payload)
      state.user = action.payload
    },
    signIn(state, action: PayloadAction<DemoProfile>) {
      state.user = action.payload
    },
    signOut(state) {
      state.user = null
    },
    updateProfile(
      state,
      action: PayloadAction<{ name: string; shippingAddress: string }>,
    ) {
      if (!state.user) return

      const updatedProfile = { ...state.user, ...action.payload }
      const index = state.profiles.findIndex(
        profile => profile.email === updatedProfile.email,
      )

      if (index !== -1) {
        state.profiles[index] = updatedProfile
      }

      state.user = updatedProfile
    },
  },
})

export const { registerProfile, signIn, signOut, updateProfile } =
  authSlice.actions

const initialCart: CartItem[] = initialAuth.user ? savedSession?.cart ?? [] : []

const cartSlice = createSlice({
  name: 'cart',
  initialState: initialCart,
  reducers: {
    itemAdded(state, action: PayloadAction<Product>) {
      const product = action.payload
      const existing = state.find(item => item.product.id === product.id)

      if (existing) {
        existing.quantity += 1
        existing.product = product
      } else {
        state.push({ product, quantity: 1 })
      }
    },
    removeOne(state, action: PayloadAction<string>) {
      const index = state.findIndex(item => item.product.id === action.payload)

      if (index === -1) return

      const item = state[index]

      if (item.quantity === 1) {
        state.splice(index, 1)
      } else {
        item.quantity -= 1
      }
    },
  },
  extraReducers: builder => {
    builder.addCase(signOut, () => [])
  },
})

export const { removeOne } = cartSlice.actions

type ApiProduct = {
  id: number
  title: string
  category: string
  price: number
  stock: number
  rating: number
  thumbnail: string
}

type ProductsState = {
  items: Product[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
}

const initialProducts: ProductsState = {
  items: [],
  status: 'idle',
}

const apiCategories = ['laptops', 'smartphones', 'tablets', 'mobile-accessories']

export const fetchProducts = createAsyncThunk<
  Product[],
  void,
  { state: { products: ProductsState } }
>(
  'products/fetchProducts',
  async (_, { signal }) => {
    const responses = await Promise.all(
      apiCategories.map(category =>
        axios.get<{ products: ApiProduct[] }>(
          `https://dummyjson.com/products/category/${category}`,
          {
            params: { limit: 8 },
            timeout: 10000,
            signal,
          },
        ),
      ),
    )

    return responses.flatMap(({ data }) =>
      data.products.map(product => ({
        id: `api-${product.id}`,
        name: product.title,
        category: product.category,
        priceCents: Math.round(product.price * 100),
        stock: product.stock,
        rating: product.rating,
        image: { url: product.thumbnail },
      })),
    )
  },
  {
    condition: (_, { getState }) => {
      const { status } = getState().products
      return status === 'idle' || status === 'failed'
    },
  },
)

const productsSlice = createSlice({
  name: 'products',
  initialState: initialProducts,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchProducts.pending, state => {
        state.status = 'loading'
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchProducts.rejected, state => {
        state.status = 'failed'
      })
  },
})

const initialReviews: Review[] = savedSession?.reviews ?? []

const reviewsSlice = createSlice({
  name: 'reviews',
  initialState: initialReviews,
  reducers: {
    reviewSaved(state, action: PayloadAction<Review>) {
      const review = action.payload
      const index = state.findIndex(item =>
        item.productId === review.productId &&
        item.authorEmail === review.authorEmail,
      )

      if (index === -1) {
        state.push(review)
      } else {
        state[index] = review
      }
    },
  },
})

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    cart: cartSlice.reducer,
    products: productsSlice.reducer,
    reviews: reviewsSlice.reducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()

type AddResult = 'added' | 'sign-in-required' | 'stock-limit'

export function addToCart(
  product: Product,
): ThunkAction<AddResult, RootState, unknown, UnknownAction> {
  return (dispatch, getState) => {
    const { auth, cart, products } = getState()

    if (!auth.user) return 'sign-in-required'

    const currentProduct =
      products.items.find(item => item.id === product.id) ?? product
    const quantity =
      cart.find(item => item.product.id === product.id)?.quantity ?? 0

    if (quantity >= currentProduct.stock) return 'stock-limit'

    dispatch(cartSlice.actions.itemAdded(currentProduct))
    return 'added'
  }
}

export function saveReview(
  productId: string,
  stars: number,
  comment: string,
): ThunkAction<boolean, RootState, unknown, UnknownAction> {
  return (dispatch, getState) => {
    const { auth, products } = getState()
    const user = auth.user
    const text = comment.trim()
    const productExists = [...accessories, ...products.items].some(
      product => product.id === productId,
    )

    if (
      !user ||
      !productExists ||
      !Number.isInteger(stars) ||
      stars < 1 ||
      stars > 5 ||
      !text ||
      text.length > 500
    ) {
      return false
    }

    dispatch(reviewsSlice.actions.reviewSaved({
      productId,
      authorEmail: user.email,
      authorName: user.name,
      stars,
      comment: text,
    }))

    return true
  }
}

let previous = store.getState()

store.subscribe(() => {
  const current = store.getState()
  const { auth, cart, reviews } = current

  if (
    auth === previous.auth &&
    cart === previous.cart &&
    reviews === previous.reviews
  ) {
    return
  }

  previous = current

  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ auth, cart, reviews }))
  } catch {
    // The current page can still use the in-memory Redux state.
  }
})