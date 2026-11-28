import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from './api'

const AuthCtx = createContext(null)
const ToastCtx = createContext(() => {})

export function Providers({ children }) {
  const [user, setUser] = useState(undefined) // undefined = cargando
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    api.getUser().then(setUser).catch(() => setUser(null))
    return api.onAuthChange(setUser)
  }, [])

  const toast = useCallback((msg, type = 'ok') => {
    const id = Math.random()
    setToasts((t) => [...t, { id, msg, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])

  const refresh = useCallback(async () => setUser(await api.getUser()), [])

  return (
    <AuthCtx.Provider value={{ user, loading: user === undefined, refresh }}>
      <ToastCtx.Provider value={toast}>
        {children}
        <div className="toasts">
          {toasts.map((t) => <div key={t.id} className={`toast ${t.type === 'err' ? 'err' : ''}`}>{t.msg}</div>)}
        </div>
      </ToastCtx.Provider>
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
export const useToast = () => useContext(ToastCtx)

export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const run = useCallback(() => {
    setState((s) => ({ ...s, loading: true }))
    return fn().then(
      (data) => setState({ data, error: null, loading: false }),
      (error) => setState({ data: null, error, loading: false }),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { run() }, [run])
  return { ...state, reload: run }
}
