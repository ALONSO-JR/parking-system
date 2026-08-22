import { useEffect, useState } from 'react'
import { Plus, Edit, Trash2, DollarSign, Loader2 } from 'lucide-react'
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
import type { Tariff, VehicleType, Subscription } from '../../types'

const tariffSchema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  vehicle_type: z.enum(['car', 'motorcycle', 'truck', 'bus', 'other']),
  price_per_hour: z.number().min(0, 'Precio inválido'),
  price_per_day: z.number().min(0).optional().nullable(),
  price_per_month: z.number().min(0).optional().nullable(),
  free_minutes: z.number().min(0).default(15),
  max_daily_hours: z.number().min(1).default(24),
})

type TariffForm = z.infer<typeof tariffSchema>

const vehicleTypes: { value: VehicleType; label: string }[] = [
  { value: 'car', label: 'Auto' },
  { value: 'motorcycle', label: 'Moto' },
  { value: 'truck', label: 'Camión' },
  { value: 'bus', label: 'Autobús' },
  { value: 'other', label: 'Otro' },
]

export function Tariffs() {
  const [tariffs, setTariffs] = useState<Tariff[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTariff, setEditingTariff] = useState<Tariff | null>(null)

  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm<TariffForm>({
    resolver: zodResolver(tariffSchema),
  })

  const fetchTariffs = async () => {
    try {
      const data = await api.getTariffs()
      setTariffs(data)
    } catch (error) {
      toast.error('Error al cargar tarifas')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTariffs()
  }, [])

  const onSubmit = async (data: TariffForm) => {
    try {
      if (editingTariff) {
        await api.updateTariff(editingTariff.id, data)
        toast.success('Tarifa actualizada')
      } else {
        await api.createTariff(data)
        toast.success('Tarifa creada')
      }
      setModalOpen(false)
      fetchTariffs()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al guardar')
    }
  }

  const handleEdit = (tariff: Tariff) => {
    setEditingTariff(tariff)
    reset({
      name: tariff.name,
      vehicle_type: tariff.vehicle_type,
      price_per_hour: tariff.price_per_hour,
      price_per_day: tariff.price_per_day || undefined,
      price_per_month: tariff.price_per_month || undefined,
      free_minutes: tariff.free_minutes,
      max_daily_hours: tariff.max_daily_hours,
    })
    setModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar esta tarifa?')) return
    try {
      await api.deleteTariff(id)
      toast.success('Tarifa eliminada')
      fetchTariffs()
    } catch (error) {
      toast.error('Error al eliminar')
    }
  }

  const openCreateModal = () => {
    setEditingTariff(null)
    reset({ name: '', vehicle_type: 'car', price_per_hour: 0, price_per_day: undefined, price_per_month: undefined, free_minutes: 15, max_daily_hours: 24 })
    setModalOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tarifas</h1>
          <p className="text-gray-500">Configura precios por tipo de vehículo</p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4 mr-2" />
          Nueva Tarifa
        </Button>
      </div>

      <Card>
        <Table
          columns={[
            { key: 'name', header: 'Nombre', render: (row) => <span className="font-medium">{row.name}</span> },
            { key: 'vehicle_type', header: 'Tipo', render: (row) => <span className="badge badge-blue capitalize">{row.vehicle_type}</span> },
            { key: 'price_per_hour', header: 'Por Hora', render: (row) => `$${row.price_per_hour.toFixed(2)}` },
            { key: 'price_per_day', header: 'Por Día', render: (row) => row.price_per_day ? `$${row.price_per_day.toFixed(2)}` : '-' },
            { key: 'price_per_month', header: 'Por Mes', render: (row) => row.price_per_month ? `$${row.price_per_month.toFixed(2)}` : '-' },
            { key: 'free_minutes', header: 'Min. Gratis', render: (row) => `${row.free_minutes} min` },
            { key: 'max_daily_hours', header: 'Máx. Día', render: (row) => `${row.max_daily_hours} hrs` },
            { key: 'is_active', header: 'Estado', render: (row) => (
              <span className={row.is_active ? 'badge badge-green' : 'badge badge-gray'}>
                {row.is_active ? 'Activa' : 'Inactiva'}
              </span>
            )},
            { key: 'actions', header: 'Acciones', render: (row) => (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => handleEdit(row)}>
                  <Edit className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700" onClick={() => handleDelete(row.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            )},
          ]}
          data={tariffs}
          keyExtractor={(row) => row.id}
          loading={loading}
          emptyMessage="No hay tarifas configuradas"
        />
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTariff ? 'Editar Tarifa' : 'Nueva Tarifa'}
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Nombre" placeholder="Ej: Auto - Hora" error={errors.name?.message} {...register('name')} />
          <Select label="Tipo de vehículo" options={vehicleTypes} error={errors.vehicle_type?.message} {...register('vehicle_type')} />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Precio por hora"
              type="number"
              step="0.01"
              min="0"
              error={errors.price_per_hour?.message}
              {...register('price_per_hour', { valueAsNumber: true })}
            />
            <Input
              label="Minutos gratis"
              type="number"
              min="0"
              error={errors.free_minutes?.message}
              {...register('free_minutes', { valueAsNumber: true })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Precio por día (opcional)"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              error={errors.price_per_day?.message}
              {...register('price_per_day', { valueAsNumber: true })}
            />
            <Input
              label="Máx. horas/día"
              type="number"
              min="1"
              error={errors.max_daily_hours?.message}
              {...register('max_daily_hours', { valueAsNumber: true })}
            />
          </div>
          <Input
            label="Precio por mes (opcional)"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            error={errors.price_per_month?.message}
            {...register('price_per_month', { valueAsNumber: true })}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" loading={loading}>
              {editingTariff ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}