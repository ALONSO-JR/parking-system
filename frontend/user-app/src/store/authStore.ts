import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '../types'
import { api } from '../services/api'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  checkAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,

      login: async (email: string, password: string) => {
        const { access_token, user } = await api.login(email, password)
        api.setToken(access_token)
        set({ user, isAuthenticated: true })
      },

      logout: () => {
        api.clearToken()
        set({ user: null, isAuthenticated: false })
      },

      checkAuth: async () => {
        api.loadToken()
        if (api.token) {
          try {
            const user = await api.getMe()
            set({ user, isAuthenticated: true })
          } catch {
            api.clearToken()
            set({ user: null, isAuthenticated: false })
          }
        }
        set({ isLoading: false })
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
)