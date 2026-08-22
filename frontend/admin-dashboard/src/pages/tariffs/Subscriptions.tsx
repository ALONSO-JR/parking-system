import { useEffect, useState } from 'react'
import { Plus, Trash2, Calendar, CreditCard, Loader2 } from 'lucide-react'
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
import { api } from '../../services/api'
import type { Subscription, Tariff, Vehicle } from '../../types'
import { format } from 'date-fns'

const subscriptionSchema = z.object({
  user_id: z.number().min(1, 'Usuario requerido'),
  vehicle_id: z.number().min(1, 'Vehículo requerido'),
  tariff_id: z.number().min(1, 'Tarifa requerida'),
  start_date: z.string().min(1, 'Fecha inicio requerida'),
  end_date: z.string().min(1, 'Fecha fin requerida'),
  auto_renew: z.boolean().default(false),
})

type SubscriptionForm = z.infer<typeof subscriptionSchema>

export function Subscriptions() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [tariffs, setTariffs] = useState<Tariff[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  const { register, handleSubmit, reset, formState: { errors }, watch, setValue } = useForm<SubscriptionForm>({
    resolver: zodResolver(subscriptionSchema),
    defaultValues: {
      start_date: format(new Date(), 'yyyy-MM-dd'),
      end_date: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      auto_renew: false,
    },
  })

  const fetchData = async () => {
    try {
      const [subsData, tariffsData, vehiclesData] = await Promise.all([
        api.getSubscriptions(),
        api.getTariffs(),
        api.getVehicles(),
      ])
      setSubscriptions(subsData)
      setTariffs(tariffsData.filter(t => t.is_active))
      setVehicles(vehiclesData.filter(v => v.is_active))
    } catch (error) {
      toast.error('Error al cargar datos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const onSubmit = async (data: SubscriptionForm) => {
    try {
      await api.createSubscription(data)
      toast.success('Suscripción creada')
      setModalOpen(false)
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al crear suscripción')
    }
  }

  const handleCancel = async (id: number) => {
    if (!confirm('¿Cancelar esta suscripción?')) return
    try {
      await api.cancelSubscription(id)
      toast.success('Suscripción cancelada')
      fetchData()
    } catch (error) {
      toast.error('Error al cancelar')
    }
  }

  const openCreateModal = () => {
    reset({ user_id: 0, vehicle_id: 0, tariff_id: 0, start_date: format(new Date(), 'yyyy-MM-dd'), end_date: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'), auto_renew: false })
    setModalOpen(true)
  }

  const getStatusBadge = (sub: Subscription) => {
    const now = new Date()
    const start = new Date(sub.start_date)
    const end = new Date(sub.end_date)
    
    if (!sub.is_active) return <span className="badge badge-gray">Cancelada</span>
    if (now < start) return <span className="badge badge-yellow">Pendiente</span>
    if (now > end) return <span className="badge badge-red">Expirada</span>
    return <span className="badge badge-green">Activa</span>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Suscripciones</h1>
          <p className="text-gray-500">Gestiona accesos mensuales y abonos</p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4 mr-2" />
          Nueva Suscripción
        </Button>
      </div>

      <Card>
        <Table
          columns={[
            { key: 'vehicle', header: 'Vehículo', render: (row) => (
              <div>
                <p className="font-mono font-medium">{row.vehicle?.plate}</p>
                <p className="text-xs text-gray-500">{row.vehicle?.brand} {row.vehicle?.model}</p>
              </div>
            )},
            { key: 'tariff', header: 'Tarifa', render: (row) => (
              <div>
                <p className="font-medium">{row.tariff?.name}</p>
                <p className="text-xs text-gray-500">${row.tariff?.price_per_month?.toFixed(2) || row.tariff?.price_per_hour?.toFixed(2)}/mes</p>
              </div>
            )},
            { key: 'start_date', header: 'Inicio', render: (row) => format(new Date(row.start_date), 'dd/MM/yyyy') },
            { key: 'end_date', header: 'Fin', render: (row) => format(new Date(row.end_date), 'dd/MM/yyyy') },
            { key: 'status', header: 'Estado', render: getStatusBadge },
            { key: 'auto_renew', header: 'Auto-renovar', render: (row) => (
              <span className={row.auto_renew ? 'badge badge-green' : 'badge badge-gray'}>
                {row.auto_renew ? 'Sí' : 'No'}
              </span>
            )},
            { key: 'actions', header: 'Acciones', render: (row) => (
              <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700" onClick={() => handleCancel(row.id)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            )},
          ]}
          data={subscriptions}
          keyExtractor={(row) => row.id}
          loading={loading}
          emptyMessage="No hay suscripciones"
        />
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nueva Suscripción"
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Select
            label="Vehículo"
            options={vehicles.map(v => ({ value: v.id.toString(), label: `${v.plate} - ${v.brand || ''} ${v.model || ''}` }))}
            error={errors.vehicle_id?.message}
            {...register('vehicle_id', { valueAsNumber: true })}
          />
          <Select
            label="Tarifa"
            options={tariffs.map(t => ({ value: t.id.toString(), label: `${t.name} - $${t.price_per_month?.toFixed(2) || t.price_per_hour.toFixed(2)}/mes` }))}
            error={errors.tariff_id?.message}
            {...register('tariff_id', { valueAsNumber: true })}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Fecha inicio" type="date" error={errors.start_date?.message} {...register('start_date')} />
            <Input label="Fecha fin" type="date" error={errors.end_date?.message} {...register('end_date')} />
          </div>
          <div className="flex items-center">
            <input type="checkbox" id="auto_renew" {...register('auto_renew')} className="h-4 w-4 text-primary-600 border-gray-300 rounded" />
            <label htmlFor="auto_renew" className="ml-2 text-sm text-gray-700">Renovación automática</label>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" loading={loading}>
              <CreditCard className="w-4 h-4 mr-2" />
              Crear
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}