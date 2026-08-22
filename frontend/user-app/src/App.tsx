import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import { Login } from './pages/Login'
import { Home } from './pages/Home'
import { Vehicles } from './pages/Vehicles'
import { Tickets } from './pages/Tickets'
import { Subscription } from './pages/Subscription'
import { Profile } from './pages/Profile'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={
        <PublicRoute>
          <Login />
        </PublicRoute>
      } />
      
      <Route element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<Home />} />
        <Route path="vehicles" element={<Vehicles />} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="subscription" element={<Subscription />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function Layout() {
  const { user, logout } = useAuthStore()
  const [selectedTab, setSelectedTab] = useState(0)

  const tabs = [
    { label: 'Inicio', icon: HomeIcon, path: '/' },
    { label: 'Vehículos', icon: CarIcon, path: '/vehicles' },
    { label: 'Tickets', icon: TicketIcon, path: '/tickets' },
    { label: 'Suscripción', icon: CreditCardIcon, path: '/subscription' },
    { label: 'Perfil', icon: UserIcon, path: '/profile' },
  ]

  return (
    <div className="min-h-screen bg-gray-50 safe-top safe-bottom">
      <div id="tabs-content" className="pb-16">
        <Outlet />
      </div>
      
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 safe-bottom" role="navigation" aria-label="Navegación principal">
        <div className="grid grid-cols-5 gap-1 px-2 py-2">
          {tabs.map((tab, index) => (
            <button
              key={tab.path}
              onClick={() => setSelectedTab(index)}
              className={`flex flex-col items-center gap-1 py-2 rounded-xl transition-colors touch-manipulation ${
                selectedTab === index 
                  ? 'text-primary-600 bg-primary-50' 
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <tab.icon className="w-6 h-6" />
              <span className="text-xs font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Home as HomeIcon, Car, Ticket, CreditCard, User, LogOut } from 'lucide-react'