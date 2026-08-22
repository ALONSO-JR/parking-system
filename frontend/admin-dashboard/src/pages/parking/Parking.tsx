import { useEffect, useState } from 'react'
import { Car, TicketCheck, ArrowRight, DollarSign, Search, RefreshCw, CreditCard } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Table } from '../../components/ui/Table'
import { Card } from '../../components/ui/Card'
import { StatCard } from '../../components/ui/Card'
import { api } from '../../services/api'
import type { Ticket, ParkingSpot, DashboardStats } from '../../types'
import { format, formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'

const entrySchema = z.object({
  plate: z.string().min(4, 'Mínimo 4 caracteres').max(10).toUpperCase(),
  spot_id: z.number().optional(),
})

type EntryForm = z.infer<typeof entrySchema>

export function Parking() {
  const [activeTickets, setActiveTickets] = useState<Ticket[]>([])
  const [spots, setSpots] = useState<ParkingSpot[]>([])
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [exitModalOpen, setExitModalOpen] = useState(false)
  const [paymentModalOpen, setPaymentModalOpen] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
  const [searchPlate, setSearchPlate] = useState('')

  const { register, handleSubmit, reset, formState: { errors }, setValue, watch } = useForm<EntryForm>({
    resolver: zodResolver(entrySchema),
  })

  const fetchData = async () => {
    try {
      const [ticketsData, spotsData, statsData] = await Promise.all([
        api.getActiveTickets(),
        api.getParkingSpots(),
        api.getDashboardStats(),
      ])
      setActiveTickets(ticketsData)
      setSpots(spotsData)
      setStats(statsData)
    } catch (error) {
      toast.error('Error al cargar datos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 15000)
    return () => clearInterval(interval)
  }, [])

  const handleEntry = async (data: EntryForm) => {
    try {
      await api.vehicleEntry(data.plate, data.spot_id)
      toast.success(`Entrada registrada para ${data.plate}`)
      setEntryModalOpen(false)
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al registrar entrada')
    }
  }

  const handleExit = async (ticketId: number) => {
    try {
      await api.vehicleExit(ticketId)
      toast.success('Salida registrada')
      setExitModalOpen(false)
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al registrar salida')
    }
  }

  const handleExitByPlate = async () => {
    if (!searchPlate.trim()) return
    try {
      await api.vehicleExitByPlate(searchPlate)
      toast.success(`Salida registrada para ${searchPlate}`)
      setSearchPlate('')
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al registrar salida')
    }
  }

  const handlePayment = async (method: 'cash' | 'card' | 'mobile') => {
    if (!selectedTicket) return
    try {
      const amount = calculateFee(selectedTicket)
      await api.processPayment(selectedTicket.id, amount, method)
      toast.success(`Pago de $${amount.toFixed(2)} procesado`)
      setPaymentModalOpen(false)
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al procesar pago')
    }
  }

  const calculateFee = (ticket: Ticket): number => {
    const entryTime = new Date(ticket.entry_time)
    const exitTime = ticket.exit_time ? new Date(ticket.exit_time) : new Date()
    const hours = Math.ceil((exitTime.getTime() - entryTime.getTime()) / (1000 * 60 * 60))
    return hours * 20
  }

  const freeSpots = spots.filter(s => !s.is_occupied && !s.is_reserved)
  const availableSpots = freeSpots.map(s => ({ value: s.id, label: `${s.spot_number} (P${s.floor})` }))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Control de Estacionamiento</h1>
          <p className="text-gray-500">Gestión de entradas, salidas y pagos</p>
        </div>
        <Button onClick={fetchData} variant="secondary">
          <RefreshCw className="w-4 h-4 mr-2" />
          Actualizar
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Plazas libres" value={stats?.free_spots || 0} icon={<Car className="w-8 h-8" />} color="green" />
        <StatCard title="Plazas ocupadas" value={stats?.occupied_spots || 0} icon={<Car className="w-8 h-8" />} color="yellow" />
        <StatCard title="Tickets activos" value={stats?.active_tickets || 0} icon={<TicketCheck className="w-8 h-8" />} color="blue" />
        <StatCard title="Ingresos hoy" value={`$${(stats?.today_revenue || 0).toLocaleString()}`} icon={<DollarSign className="w-8 h-8" />} color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card header={
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Registrar Entrada</h2>
            <Button onClick={() => setEntryModalOpen(true)} size="sm">
              <Plus className="w-4 h-4 mr-1" />
              Nueva
            </Button>
          </div>
        }>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {availableSpots.slice(0, 6).map(spot => (
                <Button
                  key={spot.value}
                  variant="secondary"
                  className="w-full justify-start"
                  onClick={() => { setValue('spot_id', spot.value); setValue('plate', ''); setEntryModalOpen(true); }}
                >
                  {spot.label}
                </Button>
              ))}
            </div>
            <div className="pt-2 border-t border-gray-100">
              <Button className="w-full" onClick={() => setEntryModalOpen(true)}>
                <Car className="w-4 h-4 mr-2" />
                Entrada Manual
              </Button>
            </div>
          </div>
        </Card>

        <Card header={
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Salida Rápida</h2>
          </div>
        }>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="Buscar por placa..."
                value={searchPlate}
                onChange={(e) => setSearchPlate(e.target.value.toUpperCase())}
                className="flex-1"
              />
              <Button onClick={handleExitByPlate} disabled={!searchPlate.trim()}>
                <ArrowRight className="w-4 h-4 mr-1" />
                Salida
              </Button>
            </div>
            <p className="text-sm text-gray-500">Escanea o escribe la placa para salida directa</p>
          </div>
        </Card>

        <Card header={<h2 className="text-lg font-semibold">Plazas Disponibles</h2>}>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {spots.filter(s => !s.is_occupied && !s.is_reserved).slice(0, 10).map(spot => (
              <div key={spot.id} className="flex items-center justify-between p-2 bg-green-50 rounded-lg">
                <span className="font-mono font-medium">{spot.spot_number}</span>
                <span className="text-sm text-gray-500">Planta {spot.floor}</span>
              </div>
            ))}
            {spots.filter(s => !s.is_occupied && !s.is_reserved).length === 0 && (
              <p className="text-center text-gray-500 py-4">No hay plazas libres</p>
            )}
          </div>
        </Card>
      </div>

      <Card header={<h2 className="text-lg font-semibold">Vehículos en el Estacionamiento</h2>}>
        <Table
          columns={[
            { key: 'ticket_number', header: 'Ticket', render: (row) => <span className="font-mono font-medium">{row.ticket_number}</span> },
            { key: 'plate', header: 'Placa', render: (row) => <span className="font-mono font-medium text-lg">{row.vehicle?.plate}</span> },
            { key: 'vehicle_type', header: 'Tipo', render: (row) => <span className="badge badge-blue capitalize">{row.vehicle?.vehicle_type}</span> },
            { key: 'spot', header: 'Plaza', render: (row) => row.spot ? (
              <span className="font-medium">{row.spot.spot_number} (P{row.spot.floor})</span>
            ) : '-'},
            { key: 'entry_time', header: 'Entrada', render: (row) => format(new Date(row.entry_time), 'dd/MM/yyyy HH:mm') },
            { key: 'duration', header: 'Tiempo', render: (row) => formatDistanceToNow(new Date(row.entry_time), { addSuffix: true, locale: es }) },
            { key: 'estimated_fee', header: 'Estimado', render: (row) => <span className="font-semibold">${calculateFee(row).toFixed(2)}</span> },
            { key: 'actions', header: 'Acciones', render: (row) => (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => { setSelectedTicket(row); setPaymentModalOpen(true); }}>
                  <DollarSign className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleExit(row.id)}>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )},
          ]}
          data={activeTickets}
          keyExtractor={(row) => row.id}
          loading={loading}
          emptyMessage="No hay vehículos en el estacionamiento"
        />
      </Card>

      <Modal isOpen={entryModalOpen} onClose={() => setEntryModalOpen(false)} title="Registrar Entrada" size="md">
        <form onSubmit={handleSubmit(handleEntry)} className="space-y-4">
          <Input label="Placa" placeholder="ABC123" error={errors.plate?.message} {...register('plate')} />
          <Select
            label="Plaza (opcional)"
            options={[{ value: '', label: 'Asignar automáticamente' }, ...availableSpots]}
            error={errors.spot_id?.message}
            {...register('spot_id', { valueAsNumber: true })}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setEntryModalOpen(false)}>Cancelar</Button>
            <Button type="submit" loading={loading}>
              <Car className="w-4 h-4 mr-2" />
              Registrar
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} title="Procesar Pago" size="md">
        {selectedTicket && (
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">Ticket: <span className="font-mono font-medium">{selectedTicket.ticket_number}</span></p>
              <p className="text-sm text-gray-600">Placa: <span className="font-mono font-medium">{selectedTicket.vehicle?.plate}</span></p>
              <p className="text-sm text-gray-600">Tiempo: {formatDistanceToNow(new Date(selectedTicket.entry_time), { addSuffix: true, locale: es })}</p>
              <p className="text-2xl font-bold text-primary-600">Total: ${calculateFee(selectedTicket).toFixed(2)}</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Button variant="secondary" className="h-20 flex flex-col" onClick={() => handlePayment('cash')}>
                <CreditCard className="w-6 h-6 mx-auto mb-1" />
                Efectivo
              </Button>
              <Button variant="secondary" className="h-20 flex flex-col" onClick={() => handlePayment('card')}>
                <CreditCard className="w-6 h-6 mx-auto mb-1" />
                Tarjeta
              </Button>
              <Button variant="secondary" className="h-20 flex flex-col" onClick={() => handlePayment('mobile')}>
                <CreditCard className="w-6 h-6 mx-auto mb-1" />
                Móvil
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}