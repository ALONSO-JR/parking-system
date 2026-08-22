import { useEffect, useState } from 'react'
import { Car, TicketCheck, CreditCard, DollarSign, Plus, RefreshCw, Clock, MapPin } from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import { api } from '../services/api'
import { Button } from '../components/Button'
import { Card, StatusCard } from '../components/Card'
import { Modal } from '../components/Modal'
import { Input } from '../components/Input'
import type { Ticket, Vehicle, DashboardStats } from '../types'
import toast from 'react-hot-toast'

export function Home() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null)
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [plateInput, setPlateInput] = useState('')

  const fetchData = async () => {
    try {
      const [ticketsData, vehiclesData] = await Promise.all([
        api.getMyActiveTickets(),
        api.getMyVehicles(),
      ])
      setVehicles(vehiclesData)
      if (ticketsData.length > 0) {
        setActiveTicket(ticketsData[0])
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  const handleQuickEntry = async (vehicle: Vehicle) => {
    try {
      await api.vehicleEntry(vehicle.plate)
      toast.success(`Entrada registrada para ${vehicle.plate}`)
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al registrar entrada')
    }
  }

  const handleManualEntry = async () => {
    if (!plateInput.trim()) return
    try {
      await api.vehicleEntry(plateInput.toUpperCase())
      toast.success(`Entrada registrada para ${plateInput.toUpperCase()}`)
      setPlateInput('')
      setEntryModalOpen(false)
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al registrar entrada')
    }
  }

  const calculateDuration = (entryTime: string) => {
    return formatDistanceToNow(new Date(entryTime), { addSuffix: true, locale: es })
  }

  const calculateFee = (entryTime: string): number => {
    const entry = new Date(entryTime)
    const now = new Date()
    const hours = Math.ceil((now.getTime() - entry.getTime()) / (1000 * 60 * 60))
    return hours * 20
  }

  if (loading) {
    return (
      <div className="p-4 space-y-4">
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="h-24 bg-gray-200 rounded-2xl" />
            <div className="h-24 bg-gray-200 rounded-2xl" />
          </div>
          <div className="h-40 bg-gray-200 rounded-2xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-6 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mi Estacionamiento</h1>
          <p className="text-gray-500">Estado actual y accesos rápidos</p>
        </div>
        <Button variant="secondary" onClick={fetchData} size="sm">
          <RefreshCw className="w-4 h-4 mr-1" />
          Actualizar
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatusCard
          title="Vehículo activo"
          value={activeTicket ? activeTicket.vehicle.plate : 'Ninguno'}
          icon={<Car className="w-6 h-6" />}
          color={activeTicket ? 'green' : 'gray'}
        />
        <StatusCard
          title="Tiempo estacionado"
          value={activeTicket ? calculateDuration(activeTicket.entry_time) : '--'}
          icon={<Clock className="w-6 h-6" />}
          color="blue"
        />
        <StatusCard
          title="Costo estimado"
          value={activeTicket ? `$${calculateFee(activeTicket.entry_time).toFixed(2)}` : '$0.00'}
          icon={<DollarSign className="w-6 h-6" />}
          color="yellow"
        />
        <StatusCard
          title="Mis vehículos"
          value={vehicles.length}
          icon={<Car className="w-6 h-6" />}
          color="purple"
        />
      </div>

      {activeTicket && (
        <Card className="bg-primary-50 border-primary-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Ticket Activo</h2>
            <span className="badge badge-green">EN ESTACIONAMIENTO</span>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="text-sm text-gray-500">Placa</p>
              <p className="text-2xl font-mono font-bold text-gray-900">{activeTicket.vehicle.plate}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Entrada</p>
              <p className="font-medium text-gray-900">{format(new Date(activeTicket.entry_time), 'dd/MM/yyyy HH:mm')}</p>
            </div>
            <div className="col-span-2">
              <p className="text-sm text-gray-500">Tipo de vehículo</p>
              <p className="font-medium text-gray-900 capitalize">{activeTicket.vehicle.vehicle_type}</p>
            </div>
          </div>
          <div className="flex items-center justify-between p-3 bg-primary-100 rounded-xl">
            <div>
              <p className="text-sm text-primary-700">Costo estimado actual</p>
              <p className="text-xl font-bold text-primary-600">${calculateFee(activeTicket.entry_time).toFixed(2)}</p>
            </div>
            <Button onClick={() => window.location.href = '/tickets'}>
              Ver detalle
            </Button>
          </div>
        </Card>
      )}

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Acceso Rápido</h2>
          <Button variant="ghost" size="sm" onClick={() => setEntryModalOpen(true)}>
            <Plus className="w-4 h-4 mr-1" />
            Manual
          </Button>
        </div>
        
        {vehicles.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {vehicles.slice(0, 4).map(vehicle => (
              <Button
                key={vehicle.id}
                variant="secondary"
                className="h-24 flex flex-col justify-center gap-2"
                onClick={() => handleQuickEntry(vehicle)}
              >
                <Car className="w-8 h-8 mx-auto text-primary-600" />
                <div className="text-center">
                  <p className="font-mono font-medium text-lg">{vehicle.plate}</p>
                  <p className="text-xs text-gray-500 capitalize">{vehicle.vehicle_type}</p>
                </div>
              </Button>
            ))}
            {vehicles.length < 4 && (
              <Button variant="ghost" className="h-24 flex flex-col justify-center gap-2" onClick={() => window.location.href = '/vehicles'}>
                <Plus className="w-8 h-8 mx-auto text-gray-400" />
                <p className="text-sm text-gray-500">Agregar vehículo</p>
              </Button>
            )}
          </div>
        ) : (
          <Button variant="secondary" className="w-full h-24 flex flex-col justify-center gap-2" onClick={() => window.location.href = '/vehicles'}>
            <Car className="w-10 h-10 mx-auto text-gray-400" />
            <p className="text-gray-500">No tienes vehículos registrados</p>
            <p className="text-sm text-gray-400">Toca para agregar uno</p>
          </Button>
        )}
      </div>

      <Modal
        isOpen={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        title="Entrada Manual"
      >
        <div className="space-y-4">
          <Input
            label="Placa del vehículo"
            placeholder="ABC123"
            value={plateInput}
            onChange={(e) => setPlateInput(e.target.value.toUpperCase())}
            autoFocus
          />
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setEntryModalOpen(false)}>Cancelar</Button>
            <Button className="flex-1" onClick={handleManualEntry}>
              Registrar Entrada
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}