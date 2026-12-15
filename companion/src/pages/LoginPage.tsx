import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { api, getSessionToken, isApiConfigured, isNetworkError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { ApiError } from '../lib/types'
import { ErrorState } from '../components/ErrorState'
import { WordMark } from '../components/WordMark'
import { useDocumentTitle } from '../components/useDocumentTitle'
import { isCompanionAppPath, isPhoneCompanionClient } from '../lib/utils'

type State = 'idle' | 'busy' | 'error'

export function LoginPage() {
  useDocumentTitle('Sign in')
  const { isAuthenticated, loading, offline, error: authError, refresh } = useAuth()
  const [params] = useSearchParams()
  const returnTo = params.get('return_to') || '/home'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [state, setState] = useState<State>('idle')
  const [error, setError] = useState<string | null>(null)

  const cloudReady = isApiConfigured()
  const phone = isPhoneCompanionClient()
  const safeReturn =
    !phone && isCompanionAppPath(returnTo.split('?')[0] || returnTo)
      ? `/get-companion?from=${encodeURIComponent(returnTo)}`
      : returnTo

  // On northwork.app, Pocket uses your Northwork account (one sign-in for everything).
  const onNorthwork =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'northwork.app' || params.get('northwork') === '1')
  const triedSilent = useRef(false)
  const [useEmail, setUseEmail] = useState(false)

  async function continueWithNorthwork(silent: boolean) {
    setState('busy')
    setError(null)
    try {
      const r = await api.loginWithNorthwork()
      if (r === 'signin') {
        setState('idle')
        if (!silent) {
          const back = `${window.location.pathname}${window.location.search}`
          window.location.href = `/api/auth/login?next=${encodeURIComponent(back)}`
        }
        return
      }
      await refresh()
      setState('idle')
    } catch (err) {
      setState('error')
      setError(err instanceof ApiError ? err.message : "Couldn't sign in with Northwork.")
    }
  }

  useEffect(() => {
    if (onNorthwork && !loading && !isAuthenticated && cloudReady && !triedSilent.current) {
      triedSilent.current = true
      void continueWithNorthwork(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onNorthwork, loading, isAuthenticated, cloudReady])

  if (!loading && isAuthenticated) {
    return <Navigate to={safeReturn} replace />
  }

  if (onNorthwork && !useEmail) {
    return (
      <div className="page stack auth-page">
        <WordMark to="/" />
        <div className="stack-sm">
          <h1>Sign in to E Series</h1>
          <p className="muted">
            E Series uses your Northwork account — the same one you use on northwork.app and in the Community.
          </p>
        </div>
        <div className="panel stack">
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={state === 'busy'}
            onClick={() => void continueWithNorthwork(false)}
          >
            {state === 'busy' ? 'Signing in…' : 'Continue with Northwork'}
          </button>
          {error ? (
            <p role="alert" className="muted">
              {error}
            </p>
          ) : null}
          <p className="muted small">
            New to E Series? Continue with Northwork to create your account. Already have an E Series Cloud
            account? Use the same email to keep everything.
          </p>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => setUseEmail(true)}>
            Sign in with email (existing accounts)
          </button>
        </div>
      </div>
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!cloudReady) {
      setError('E Series Cloud is temporarily unavailable. Try again later.')
      return
    }
    setState('busy')
    setError(null)
    try {
      await api.login(email.trim(), password)
      if (!getSessionToken()) {
        throw new ApiError("Couldn't save your sign-in on this device. Try again.", 0)
      }
      await refresh()
      setState('idle')
    } catch (err) {
      setState('error')
      if (isNetworkError(err)) {
        setError(
          err instanceof ApiError && err.code === 'not_connected'
            ? 'E Series Cloud is temporarily unavailable. Try again later.'
            : "You're offline or the server is unreachable.",
        )
      } else if (err instanceof ApiError) {
        setError(err.message || "Couldn't sign in.")
      } else {
        setError("Couldn't sign in.")
      }
    }
  }

  return (
    <div className="page stack auth-page">
      <WordMark to="/" />
      <div className="stack-sm">
        <h1>Sign in with email</h1>
        <p className="muted">
          For existing E Series Cloud accounts. Use the email and password you signed up with.
        </p>
        <p className="muted">
          New to E Series? New accounts use Continue with Northwork
          {onNorthwork ? '.' : (
            <>
              {' '}in Companion at{' '}
              <a href="https://northwork.app/e1/app/">northwork.app/e1/app</a>.
            </>
          )}
        </p>
        {!phone ? (
          <p className="muted">
            Companion works on your phone. On a Mac, you can{' '}
            <Link to="/control">control E1</Link> (Wi‑Fi and settings) or open E Series Cloud admin.{' '}
            <Link to="/get-companion">Download Companion</Link> on your phone to link E1 and use it
            every day.
          </p>
        ) : null}
      </div>

      {onNorthwork ? null : (
      <div className="panel" role="note">
        <p>
          <strong>Companion has moved to Northwork.</strong> Companion now lives at{' '}
          <a href="https://northwork.app/e1/app/">northwork.app/e1/app</a> and uses your Northwork
          account. This address will stop working soon.
        </p>
      </div>
      )}

      {!cloudReady || offline ? (
        <div className="panel" role="status">
          <p className="muted">
            E Series Cloud is temporarily unavailable. Try signing in again in a few minutes.
          </p>
          {authError ? <p className="muted">{authError}</p> : null}
        </div>
      ) : null}

      <form className="panel stack" onSubmit={(e) => void onSubmit(e)}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={state === 'busy' || !cloudReady}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={state === 'busy' || !cloudReady}
          />
        </div>
        {error ? (
          error.includes('unreachable') || error.includes('unavailable') ? (
            <ErrorState message={error} onRetry={() => setError(null)} />
          ) : (
            <p className="error-box" role="alert">
              {error}
            </p>
          )
        ) : null}
        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={state === 'busy' || !cloudReady}
        >
          {state === 'busy' ? 'Signing in…' : 'Sign in'}
        </button>
        {onNorthwork ? (
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => {
              setUseEmail(false)
              setState('idle')
              setError(null)
            }}
          >
            Continue with Northwork instead
          </button>
        ) : null}
      </form>

      <p className="footer-note">
        E Series Cloud syncs Notes, Lists, Music, and Reading between E1 and Companion on your
        phone.
      </p>
      {returnTo.startsWith('/pair') || returnTo.startsWith('/link') ? (
        <p className="muted" style={{ textAlign: 'center', fontSize: '0.875rem' }}>
          After sign-in you&apos;ll continue linking your E1.{' '}
          <Link to={returnTo}>Back to linking</Link>
        </p>
      ) : null}
    </div>
  )
}
