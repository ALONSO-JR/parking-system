import { useEffect, useState } from 'react'
import { Car, TicketCheck, DollarSign, ArrowUpRight, ArrowDownRight, RefreshCw } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { api } from '../../services/api'
import { StatCard } from '../../components/ui/Card'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Table } from '../../components/ui/Table'
import type { DashboardStats, Ticket, ParkingSpot } from '../../types'
import { format, formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'

export function Dashboard() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([])
  const [spots, setSpots] = useState<ParkingSpot[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    try {
      const [statsData, ticketsData, spotsData] = await Promise.all([
        api.getDashboardStats(),
        api.getActiveTickets(),
        api.getParkingSpots(),
      ])
      setStats(statsData)
      setRecentTickets(ticketsData.slice(0, 10))
      setSpots(spotsData)
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">Resumen del estado del estacionamiento</p>
        </div>
        <Button variant="secondary" onClick={fetchData}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Actualizar
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Plazas totales"
          value={stats?.total_spots || 0}
          icon={<Car className="w-8 h-8" />}
          color="blue"
        />
        <StatCard
          title="Plazas ocupadas"
          value={stats?.occupied_spots || 0}
          icon={<Car className="w-8 h-8" />}
          color="yellow"
        />
        <StatCard
          title="Tickets activos"
          value={stats?.active_tickets || 0}
          icon={<TicketCheck className="w-8 h-8" />}
          color="green"
        />
        <StatCard
          title="Ingresos hoy"
          value={`$${(stats?.today_revenue || 0).toLocaleString()}`}
          icon={<DollarSign className="w-8 h-8" />}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card header={<h2 className="text-lg font-semibold">Tickets Recientes</h2>}>
          <Table
            columns={[
              { key: 'ticket_number', header: 'Ticket' },
              { key: 'plate', header: 'Placa', render: (row) => row.vehicle?.plate },
              { key: 'entry_time', header: 'Entrada', render: (row) => format(new Date(row.entry_time), 'HH:mm:ss') },
              { key: 'duration', header: 'Duración', render: (row) => formatDistanceToNow(new Date(row.entry_time), { addSuffix: true, locale: es }) },
              { key: 'spot', header: 'Plaza', render: (row) => row.spot?.spot_number || '-' },
              { key: 'status', header: 'Estado', render: (row) => (
                <span className="badge badge-green">{row.status}</span>
              )},
            ]}
            data={recentTickets}
            keyExtractor={(row) => row.id}
            emptyMessage="No hay tickets activos"
          />
        </Card>

        <Card header={<h2 className="text-lg font-semibold">Ocupación por Planta</h2>}>
          <div className="space-y-4">
            {spots.reduce((acc, spot) => {
              if (!acc[spot.floor]) acc[spot.floor] = { total: 0, occupied: 0 }
              acc[spot.floor].total++
              if (spot.is_occupied) acc[spot.floor].occupied++
              return acc
            }, {} as Record<number, { total: number; occupied: number }>) as any
          } && Object.entries(
            spots.reduce((acc, spot) => {
              if (!acc[spot.floor]) acc[spot.floor] = { total: 0, occupied: 0 }
              acc[spot.floor].total++
              if (spot.is_occupied) acc[spot.floor].occupied++
              return acc
            }, {} as Record<number, { total: number; occupied: number }>)
          ).map(([floor, data]) => (
            <div key={floor} className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Planta {floor}</span>
                <span>{data.occupied} / {data.total}</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary-600 rounded-full transition-all"
                  style={{ width: `${data.total > 0 ? (data.occupied / data.total) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card header={<h2 className="text-lg font-semibold">Acciones Rápidas</h2>}>
          <div className="space-y-3">
            <Button className="w-full justify-start" onClick={() => window.location.href = '/parking'}>
              <Car className="w-5 h-5 mr-2" />
              Registrar Entrada
            </Button>
            <Button className="w-full justify-start" variant="secondary" onClick={() => window.location.href = '/vehicles'}>
              <TicketCheck className="w-5 h-5 mr-2" />
              Gestionar Vehículos
            </Button>
            <Button className="w-full justify-start" variant="secondary" onClick={() => window.location.href = '/tariffs'}>
              <DollarSign className="w-5 h-5 mr-2" />
              Configurar Tarifas
            </Button>
          </div>
        </Card>
        
        <Card header={<h2 className="text-lg font-semibold">Estadísticas del Día</h2>}>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Entradas hoy</span>
              <span className="font-semibold">{stats?.today_entries || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Salidas hoy</span>
              <span className="font-semibold">{stats?.today_exits || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Plazas libres</span>
              <span className="font-semibold text-green-600">{stats?.free_spots || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Ocupación</span>
              <span className="font-semibold">
                {stats && stats.total_spots > 0 
                  ? `${Math.round((stats.occupied_spots / stats.total_spots) * 100)}%`
                  : '0%'}
              </span>
            </div>
          </div>
        </Card>

        <Card header={<h2 className="text-lg font-semibold">Estado del Sistema</h2>}>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">API Backend</span>
              <span className="badge badge-green">Online</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Base de Datos</span>
              <span className="badge badge-green">Conectada</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Hardware</span>
              <span className="badge badge-blue">Mock Mode</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Última actualización</span>
              <span className="font-mono text-sm">{format(new Date(), 'HH:mm:ss')}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}