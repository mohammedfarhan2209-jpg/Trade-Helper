import { useEffect, useState, type ReactNode } from 'react'
import { LogOut } from 'lucide-react'

const eventName = 'trade-helper:sign-out'
export function SignOut() {
  return (
    <button
      className="sign-out"
      title="Sign out"
      aria-label="Sign out"
      onClick={() => window.dispatchEvent(new Event(eventName))}
    >
      <LogOut />
    </button>
  )
}

export function PrivateSession({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'checking' | 'ready' | 'locked' | 'logoutError' | 'leaving'>(
    'checking',
  )
  async function signOut() {
    setStatus('leaving')
    try {
      const result = await fetch('/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      })
      if (result.status !== 204) throw Error()
      if ('BroadcastChannel' in window) {
        const channel = new BroadcastChannel(eventName)
        channel.postMessage('logout')
        channel.close()
      }
      location.replace('/')
    } catch {
      setStatus('logoutError')
    }
  }
  useEffect(() => {
    let stopped = false
    let busy = false
    let expiry = 0
    function lock() {
      stopped = true
      clearTimeout(expiry)
      setStatus('locked')
    }
    function leave() {
      lock()
      void signOut()
    }
    function home() {
      lock()
      location.replace('/')
    }
    async function verify() {
      if (busy || stopped) return
      busy = true
      const start = performance.now()
      try {
        const res = await fetch('/auth/session', {
          cache: 'no-store',
          credentials: 'same-origin',
          signal: AbortSignal.timeout(8000),
        })
        if (stopped) return
        if (res.status === 401) {
          home()
          return
        }
        if (!res.ok) throw Error()
        const { remaining } = await res.json()
        if (stopped) return
        if (!Number.isInteger(remaining) || remaining <= 0 || remaining > 28800) throw Error()
        clearTimeout(expiry)
        expiry = window.setTimeout(home, Math.max(0, remaining * 1000 - (performance.now() - start)))
        setStatus('ready')
      } catch {
        if (!stopped) lock()
      } finally {
        busy = false
      }
    }
    function refresh() {
      if (!document.hidden) void verify()
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) home()
    }
    function hide(e: PageTransitionEvent) {
      if (e.persisted) lock()
    }
    const channel = 'BroadcastChannel' in window ? new BroadcastChannel(eventName) : null
    if (channel) channel.onmessage = home
    window.addEventListener(eventName, leave)
    window.addEventListener('pageshow', restore)
    window.addEventListener('pagehide', hide)
    document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 60000)
    void verify()
    return () => {
      stopped = true
      clearTimeout(expiry)
      clearInterval(timer)
      channel?.close()
      window.removeEventListener(eventName, leave)
      window.removeEventListener('pageshow', restore)
      window.removeEventListener('pagehide', hide)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  if (status === 'ready') return children
  return (
    <div className="session-notice" role="status">
      {status === 'checking' ? (
        'Checking private access…'
      ) : status === 'leaving' ? (
        'Signing out…'
      ) : status === 'logoutError' ? (
        <>
          Sign-out could not be confirmed. Reconnect and try again.
          <button onClick={signOut}>Retry sign-out</button>
        </>
      ) : (
        <>
          The session could not be verified. Charts are locked.
          <button onClick={() => location.replace('/')}>Check access</button>
          <button onClick={signOut}>Sign out</button>
        </>
      )}
    </div>
  )
}
