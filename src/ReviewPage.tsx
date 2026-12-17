import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import Rating from '@mui/material/Rating'
import { accessories } from './catalog'
import {
  fetchProducts,
  saveReview,
  useAppDispatch,
  useAppSelector,
} from './Store'

type ReviewFormProps = {
  productId: string
  productName: string
  initialStars: number | null
  initialComment: string
}

function ReviewForm({
  productId,
  productName,
  initialStars,
  initialComment,
}: ReviewFormProps) {
  const [stars, setStars] = useState<number | null>(initialStars)
  const [comment, setComment] = useState(initialComment)
  const [error, setError] = useState('')
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const productPath = `/products/${productId}`
  const isEditing = initialStars !== null

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (stars === null || !comment.trim()) {
      setError('Choose a star rating and write a short review.')
      return
    }

    if (!dispatch(saveReview(productId, stars, comment))) {
      setError('Could not save your review. Please try again.')
      return
    }

    navigate(productPath, { replace: true })
  }

  return (
    <section className="panel profile-page" aria-labelledby="review-heading">
      <Link className="text-link" to={productPath}>← Back to product</Link>

      <h1 className="page-heading" id="review-heading">
        {isEditing ? 'Edit your review' : 'Write a review'}
      </h1>
      <p>{productName}</p>

      <form className="profile-form" onSubmit={handleSubmit}>
        <fieldset className="review-fieldset">
          <legend>Your rating</legend>
          <Rating
            name="review-stars"
            value={stars}
            precision={1}
            onChange={(_, value) => {
              setStars(value)
              setError('')
            }}
          />
        </fieldset>

        <label htmlFor="review-comment">Your review</label>
        <textarea
          id="review-comment"
          aria-describedby="review-character-count"
          rows={4}
          maxLength={500}
          required
          value={comment}
          onChange={event => {
            setComment(event.target.value)
            setError('')
          }}
        />
        <p className="muted" id="review-character-count">
          {comment.length}/500 characters
        </p>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button className="button" type="submit">
          {isEditing ? 'Save changes' : 'Publish review'}
        </button>
      </form>
    </section>
  )
}

export default function ReviewPage() {
  const { id } = useParams()
  const { items, status } = useAppSelector(state => state.products)
  const user = useAppSelector(state => state.auth.user)
  const existing = useAppSelector(state =>
    state.reviews.find(review =>
      review.productId === id && review.authorEmail === user?.email,
    ),
  )
  const dispatch = useAppDispatch()
  const product = [...accessories, ...items].find(item => item.id === id)

  if (!id || !/^[a-z0-9-]+$/.test(id)) {
    return <p>Product not found.</p>
  }

  if (!user) {
    const query = new URLSearchParams({ next: `/products/${id}/review` })
    return <Navigate to={`/login?${query}`} replace />
  }

  if (!product) {
    if (status === 'idle' || status === 'loading') {
      return <p role="status">Loading product…</p>
    }

    if (status === 'failed') {
      return (
        <div className="panel">
          <p role="alert">Could not load this product.</p>
          <button
            className="button"
            type="button"
            onClick={() => void dispatch(fetchProducts())}
          >
            Try again
          </button>
        </div>
      )
    }

    return <p>Product not found.</p>
  }

  return (
    <ReviewForm
      key={`${product.id}:${user.email}`}
      productId={product.id}
      productName={product.name}
      initialStars={existing?.stars ?? null}
      initialComment={existing?.comment ?? ''}
    />
  )
}