import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate } from 'react-router'
import { updateProfile, useAppDispatch, useAppSelector } from './Store'
import type { DemoProfile } from './Store'

function ProfileForm({ user }: { user: DemoProfile }) {
  const dispatch = useAppDispatch()
  const [name, setName] = useState(user.name)
  const [address, setAddress] = useState(user.shippingAddress ?? '')
  const [saved, setSaved] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()
    const trimmedAddress = address.trim()

    if (!trimmedName) return

    dispatch(updateProfile({
      name: trimmedName,
      shippingAddress: trimmedAddress,
    }))

    setName(trimmedName)
    setAddress(trimmedAddress)
    setSaved(true)
  }

  return (
    <section className="panel profile-page" aria-labelledby="profile-heading">
      <h1 id="profile-heading">My profile</h1>

      <form className="profile-form" onSubmit={handleSubmit}>
        <label htmlFor="profile-name">Display name</label>
        <input
          id="profile-name"
          autoComplete="name"
          value={name}
          maxLength={80}
          required
          onChange={event => {
            setName(event.target.value)
            setSaved(false)
          }}
        />

        <label htmlFor="profile-email">Account email</label>
        <input id="profile-email" type="email" value={user.email} readOnly />

        <label htmlFor="profile-address">Shipping address</label>
        <textarea
          id="profile-address"
          rows={3}
          maxLength={250}
          value={address}
          onChange={event => {
            setAddress(event.target.value)
            setSaved(false)
          }}
        />

        <button className="button" type="submit" disabled={!name.trim()}>
          Save changes
        </button>

        {saved && <p className="save-status" role="status">Profile saved.</p>}
      </form>
    </section>
  )
}

export default function ProfilePage() {
  const user = useAppSelector(state => state.auth.user)

  if (!user) {
    return <Navigate to="/login?next=%2Fprofile" replace />
  }

  return <ProfileForm key={user.email} user={user} />
}