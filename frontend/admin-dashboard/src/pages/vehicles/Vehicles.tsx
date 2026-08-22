import { useEffect, useState } from 'react'
import { Plus, Search, Edit, Trash2, Car, Loader2 } from 'lucide-react'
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
import type { Vehicle, VehicleType } from '../../types'

const vehicleSchema = z.object({
  plate: z.string().min(4, 'Mínimo 4 caracteres').max(10).toUpperCase(),
  vehicle_type: z.enum(['car', 'motorcycle', 'truck', 'bus', 'other']),
  brand: z.string().optional(),
  model: z.string().optional(),
  color: z.string().optional(),
  rfid_tag: z.string().optional(),
})

type VehicleForm = z.infer<typeof vehicleSchema>

const vehicleTypes: { value: VehicleType; label: string }[] = [
  { value: 'car', label: 'Auto' },
  { value: 'motorcycle', label: 'Moto' },
  { value: 'truck', label: 'Camión' },
  { value: 'bus', label: 'Autobús' },
  { value: 'other', label: 'Otro' },
]

export function Vehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)

  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm<VehicleForm>({
    resolver: zodResolver(vehicleSchema),
  })

  const fetchVehicles = async () => {
    try {
      const data = await api.getVehicles()
      setVehicles(data)
    } catch (error) {
      toast.error('Error al cargar vehículos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchVehicles()
  }, [])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      try {
        const data = await api.searchVehicles(searchQuery)
        setVehicles(data)
      } catch (error) {
        toast.error('Error en la búsqueda')
      }
    } else {
      fetchVehicles()
    }
  }

  const onSubmit = async (data: VehicleForm) => {
    try {
      if (editingVehicle) {
        await api.updateVehicle(editingVehicle.id, data)
        toast.success('Vehículo actualizado')
      } else {
        await api.createVehicle(data)
        toast.success('Vehículo creado')
      }
      setModalOpen(false)
      fetchVehicles()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al guardar')
    }
  }

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle)
    reset({
      plate: vehicle.plate,
      vehicle_type: vehicle.vehicle_type,
      brand: vehicle.brand || '',
      model: vehicle.model || '',
      color: vehicle.color || '',
      rfid_tag: vehicle.rfid_tag || '',
    })
    setModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar este vehículo?')) return
    try {
      await api.deleteVehicle(id)
      toast.success('Vehículo eliminado')
      fetchVehicles()
    } catch (error) {
      toast.error('Error al eliminar')
    }
  }

  const openCreateModal = () => {
    setEditingVehicle(null)
    reset({ plate: '', vehicle_type: 'car', brand: '', model: '', color: '', rfid_tag: '' })
    setModalOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestión de Vehículos</h1>
          <p className="text-gray-500">Registra y administra vehículos autorizados</p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4 mr-2" />
          Nuevo Vehículo
        </Button>
      </div>

      <Card>
        <form onSubmit={handleSearch} className="flex gap-4 mb-6">
          <div className="flex-1 max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por placa..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </form>

        <Table
          columns={[
            { key: 'plate', header: 'Placa', render: (row) => <span className="font-mono font-medium">{row.plate}</span> },
            { key: 'vehicle_type', header: 'Tipo', render: (row) => (
              <span className="badge badge-blue capitalize">{row.vehicle_type}</span>
            )},
            { key: 'brand', header: 'Marca', render: (row) => row.brand || '-' },
            { key: 'model', header: 'Modelo', render: (row) => row.model || '-' },
            { key: 'color', header: 'Color', render: (row) => row.color || '-' },
            { key: 'rfid_tag', header: 'RFID', render: (row) => row.rfid_tag || '-' },
            { key: 'is_active', header: 'Estado', render: (row) => (
              <span className={row.is_active ? 'badge badge-green' : 'badge badge-gray'}>
                {row.is_active ? 'Activo' : 'Inactivo'}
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
          data={vehicles}
          keyExtractor={(row) => row.id}
          loading={loading}
          emptyMessage="No hay vehículos registrados"
        />
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVehicle ? 'Editar Vehículo' : 'Nuevo Vehículo'}
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Placa" placeholder="ABC123" error={errors.plate?.message} {...register('plate')} />
          <Select
            label="Tipo"
            options={vehicleTypes}
            error={errors.vehicle_type?.message}
            {...register('vehicle_type')}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Marca" placeholder="Toyota" error={errors.brand?.message} {...register('brand')} />
            <Input label="Modelo" placeholder="Corolla" error={errors.model?.message} {...register('model')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Color" placeholder="Rojo" error={errors.color?.message} {...register('color')} />
            <Input label="Tag RFID" placeholder="Opcional" error={errors.rfid_tag?.message} {...register('rfid_tag')} />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" loading={loading}>
              {editingVehicle ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}