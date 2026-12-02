import axios from 'axios'

// Base URL of the Laravel API. Set VITE_API_URL in .env.local (development) or
// .env.production.local (server build); see .env.example. It is read at build time,
// so run "npm run build" again after changing it.
export const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

const TOKEN_KEY = 'token'
const USER_KEY = 'user'

export const getToken = () => localStorage.getItem(TOKEN_KEY)

export function saveLogin(token: string, user: unknown) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearLogin() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export const api = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json' },
})

// Every request carries the login token. The backend uses it to check access
// and to record who did what in the audit trail.
api.interceptors.request.use(config => {
  const token = getToken()
  if (token)
    config.headers.Authorization = `Bearer ${token}`

  return config
})

// Token missing, expired or revoked: log out and go back to the login page
api.interceptors.response.use(
  response => response,
  error => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      clearLogin()
      if (window.location.pathname !== '/login')
        window.location.assign('/login')
    }

    return Promise.reject(error)
  },
)
