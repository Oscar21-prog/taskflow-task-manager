import { useState, type FormEvent } from 'react'

const API_URL = 'http://localhost:3000'

export default function AuthPage() {
  const [mode, setMode] = useState<'signin' | 'register'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const csrfResponse = await fetch(`${API_URL}/auth/csrf`, {
        credentials: 'include',
      })
      const { csrfToken } = (await csrfResponse.json()) as {
        csrfToken?: string
      }

      if (!csrfResponse.ok || !csrfToken) {
        throw new Error('Could not start sign in. Please try again.')
      }

      const response = await fetch(`${API_URL}/auth/callback/credentials`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'X-Auth-Return-Redirect': '1',
        },
        body: new URLSearchParams({
          email: email.trim(),
          password,
          csrfToken,
          callbackUrl: window.location.origin,
        }),
      })

      const result = (await response.json()) as { url?: string }

      if (!response.ok || !result.url) {
        throw new Error('Could not sign in. Please try again.')
      }

      const destination = new URL(result.url, window.location.origin)

      if (destination.searchParams.has('error')) {
        setError('Email or password is incorrect.')
        return
      }

      window.location.assign(destination.href)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not sign in. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }
  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, password }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? 'Could not create your account')
      }

      setMessage('Account created. You can now sign in.')
      setMode('signin')
      setPassword('')
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not create your account',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
        background: '#f7f8fc',
        fontFamily: 'DM Sans, sans-serif',
      }}
    >
      <section
        style={{
          width: '100%',
          maxWidth: 410,
          padding: 32,
          border: '1px solid #edecf3',
          borderRadius: 16,
          background: '#fff',
          boxShadow: '0 16px 45px #30285c12',
        }}
      >
        <div style={{ color: '#7761e9', fontWeight: 800, fontSize: 22 }}>
          taskflow<span style={{ color: '#b5a9f5' }}>.</span>
        </div>

        <h1 style={{ margin: '24px 0 8px', fontSize: 24, color: '#29283f' }}>
          {mode === 'signin' ? 'Welcome back' : 'Create your account'}
        </h1>

        <p style={{ color: '#858394', fontSize: 14, lineHeight: 1.5 }}>
          {mode === 'signin'
            ? 'Sign in to manage your tasks.'
            : 'Create an account to start organizing your tasks.'}
        </p>

        {message && (
          <p role="status" style={{ color: '#328566', fontSize: 13 }}>
            {message}
          </p>
        )}

        {error && (
          <p role="alert" style={{ color: '#b42318', fontSize: 13 }}>
            {error}
          </p>
        )}

        {mode === 'register' ? (
          <form
            onSubmit={register}
            style={{ display: 'grid', gap: 13, marginTop: 22 }}
          >
            <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              Name
              <input
                required
                minLength={2}
                maxLength={60}
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              Email
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              Password (at least 8 characters)
              <input
                required
                type="password"
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                style={inputStyle}
              />
            </label>

            <button className="primary-button" type="submit" disabled={loading}>
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        ) : (
          <form
            onSubmit={signIn}
            style={{ display: 'grid', gap: 13, marginTop: 22 }}
          >
            <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              Email
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              Password
              <input
                required
                type="password"
                minLength={8}
                maxLength={72}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                style={inputStyle}
              />
            </label>

            <button className="primary-button" type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        )}

        <p style={{ marginTop: 22, color: '#858394', fontSize: 13 }}>
          {mode === 'signin'
            ? 'New to Taskflow? '
            : 'Already have an account? '}
          <button
            type="button"
            onClick={() => {
              setError('')
              setMessage('')
              setMode(mode === 'signin' ? 'register' : 'signin')
            }}
            style={{
              border: 0,
              padding: 0,
              background: 'transparent',
              color: '#6e59d7',
              cursor: 'pointer',
              font: 'inherit',
              fontWeight: 700,
            }}
          >
            {mode === 'signin' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </section>
    </main>
  )
}

const inputStyle = {
  width: '100%',
  height: 40,
  padding: '0 11px',
  border: '1px solid #e5e3ed',
  borderRadius: 8,
  font: 'inherit',
  boxSizing: 'border-box' as const,
}
