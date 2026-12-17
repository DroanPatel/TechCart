import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import {
  registerProfile,
  signIn,
  useAppDispatch,
  useAppSelector,
} from './Store'

type AuthPageProps = {
  mode: 'login' | 'signup'
}

function getReturnPage(requestedPage: string | null) {
  if (requestedPage === '/cart' || requestedPage === '/profile') {
    return requestedPage
  }

  if (requestedPage && /^\/products\/[a-z0-9-]+\/review$/.test(requestedPage)) {
    return requestedPage
  }

  return '/'
}

export default function AuthPage({ mode }: AuthPageProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [params] = useSearchParams()
  const { user, profiles } = useAppSelector(state => state.auth)
  const dispatch = useAppDispatch()

  const isSignup = mode === 'signup'
  const nextPage = getReturnPage(params.get('next'))
  const nextQuery =
    nextPage === '/' ? '' : `?${new URLSearchParams({ next: nextPage })}`

  if (user) return <Navigate to={nextPage} replace />

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const normalizedEmail = email.trim().toLowerCase()
    const profile = profiles.find(item => item.email === normalizedEmail)
    const displayName = name.trim()

    if (!normalizedEmail) {
      setError('Enter your email address.')
      return
    }

    if (isSignup) {
      if (!displayName) {
        setError('Enter your name.')
        return
      }

      if (profile) {
        setError('A demo profile already uses this email. Sign in instead.')
        return
      }

      dispatch(registerProfile({
        name: displayName,
        email: normalizedEmail,
      }))
      return
    }

    if (!profile) {
      setError('No demo profile was found for this email. Create one first.')
      return
    }

    dispatch(signIn(profile))
  }

  return (
    <section className="auth-layout" aria-labelledby="auth-heading">
      <div className="auth-intro">
        <Link className="auth-back" to="/">← Back to TechCart</Link>
        <h2>
          {isSignup ? 'Get set up with TechCart.' : 'Welcome back to TechCart.'}
        </h2>
        <p>
          {isSignup
            ? 'Create a demo profile to shop and review products.'
            : 'Sign in with your demo email to continue.'}
        </p>
      </div>

      <div className="auth-panel">
        <h1 id="auth-heading">
          {isSignup ? 'Create a demo account' : 'Sign in'}
        </h1>
        <p className="muted">Use sample details in this browser demo.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && (
            <div className="field">
              <label htmlFor="auth-name">Full name</label>
              <input
                id="auth-name"
                autoComplete="name"
                required
                maxLength={80}
                placeholder="Alex Morgan"
                value={name}
                onChange={event => {
                  setName(event.target.value)
                  setError('')
                }}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="alex@example.com"
              value={email}
              onChange={event => {
                setEmail(event.target.value)
                setError('')
              }}
            />
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button className="button" type="submit">
            {isSignup ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? 'Already have a demo account? ' : 'New to TechCart? '}
          <Link
            className="text-link"
            to={(isSignup ? '/login' : '/signup') + nextQuery}
          >
            {isSignup ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </section>
  )
}