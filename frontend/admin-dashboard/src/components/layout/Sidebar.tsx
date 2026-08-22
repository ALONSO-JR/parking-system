import { NavLink, useLocation } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Car, 
  Ticket, 
  DollarSign, 
  CreditCard,
  Settings,
  Users,
  BarChart2,
  LogOut
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import clsx from 'clsx'

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard, roles: ['admin', 'operator'] },
  { name: 'Vehículos', href: '/vehicles', icon: Car, roles: ['admin', 'operator'] },
  { name: 'Estacionamiento', href: '/parking', icon: Ticket, roles: ['admin', 'operator'] },
  { name: 'Tarifas', href: '/tariffs', icon: DollarSign, roles: ['admin'] },
  { name: 'Suscripciones', href: '/subscriptions', icon: CreditCard, roles: ['admin', 'operator'] },
  { name: 'Reportes', href: '/reports', icon: BarChart2, roles: ['admin'] },
  { name: 'Usuarios', href: '/users', icon: Users, roles: ['admin'] },
  { name: 'Configuración', href: '/settings', icon: Settings, roles: ['admin'] },
]

export function Sidebar() {
  const location = useLocation()
  const { user, logout } = useAuthStore()

  const filteredNav = navigation.filter((item) => 
    user && item.roles.includes(user.role)
  )

  return (
    <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 lg:translate-x-0">
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-primary-600">Parking Admin</h1>
        </div>
        
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto" aria-label="Navegación principal">
          {filteredNav.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) => clsx(
                'flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors',
                isActive 
                  ? 'bg-primary-50 text-primary-700' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              )}
              aria-current={({ isActive }) => isActive ? 'page' : undefined}
            >
              <item.icon className="w-5 h-5 mr-3 flex-shrink-0" aria-hidden="true" />
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center px-3 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
              <span className="text-sm font-medium text-primary-700">
                {user?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="ml-3 flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.full_name || 'Usuario'}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center px-3 py-2 text-sm font-medium text-gray-600 rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            <LogOut className="w-5 h-5 mr-3" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </aside>
  )
}