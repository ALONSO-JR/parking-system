import { useEffect, useState } from 'react'
import { Plus, Edit, Trash2, Car, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { Select } from '../components/Select'
import { Card } from '../components/Card'
import { Modal } from '../components/Modal'
import { api } from '../services/api'
import type { Vehicle, VehicleType } from '../types'

const vehicleSchema = z.object({
  plate: z.string().min(4, 'Mínimo 4 caracteres').max(10).toUpperCase(),
  vehicle_type: z.enum(['car', 'motorcycle', 'truck', 'bus', 'other']),
  brand: z.string().optional(),
  model: z.string().optional(),
  color: z.string().optional(),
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
  const [modalOpen, setModalOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<VehicleForm>({
    resolver: zodResolver(vehicleSchema),
  })

  const fetchVehicles = async () => {
    try {
      const data = await api.getMyVehicles()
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

  const onSubmit = async (data: VehicleForm) => {
    try {
      if (editingVehicle) {
        await api.updateVehicle(editingVehicle.id, data)
        toast.success('Vehículo actualizado')
      } else {
        await api.createVehicle(data)
        toast.success('Vehículo agregado')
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
    reset({ plate: '', vehicle_type: 'car', brand: '', model: '', color: '' })
    setModalOpen(true)
  }

  return (
    <div className="p-4 space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mis Vehículos</h1>
          <p className="text-gray-500">Gestiona tus vehículos registrados</p>
        </div>
        <Button onClick={openCreateModal} size="sm">
          <Plus className="w-4 h-4 mr-1" />
          Agregar
        </Button>
      </div>

      {vehicles.length === 0 ? (
        <Card className="text-center py-12">
          <Car className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No tienes vehículos</h3>
          <p className="text-gray-500 mb-6">Agrega tu primer vehículo para usar el estacionamiento</p>
          <Button onClick={openCreateModal}>
            <Plus className="w-4 h-4 mr-2" />
            Agregar Vehículo
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {vehicles.map(vehicle => (
            <Card key={vehicle.id} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-primary-100 rounded-xl flex items-center justify-center">
                  <Car className="w-7 h-7 text-primary-600" />
                </div>
                <div>
                  <p className="font-mono font-medium text-lg">{vehicle.plate}</p>
                  <p className="text-sm text-gray-500 capitalize">{vehicle.vehicle_type}</p>
                  {(vehicle.brand || vehicle.model) && (
                    <p className="text-xs text-gray-400">{vehicle.brand || ''} {vehicle.model || ''}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => handleEdit(vehicle)}>
                  <Edit className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDelete(vehicle.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVehicle ? 'Editar Vehículo' : 'Nuevo Vehículo'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Placa" placeholder="ABC123" error={errors.plate?.message} {...register('plate')} />
          <Select
            label="Tipo de vehículo"
            options={vehicleTypes}
            error={errors.vehicle_type?.message}
            {...register('vehicle_type')}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Marca" placeholder="Toyota" error={errors.brand?.message} {...register('brand')} />
            <Input label="Modelo" placeholder="Corolla" error={errors.model?.message} {...register('model')} />
          </div>
          <Input label="Color" placeholder="Rojo" error={errors.color?.message} {...register('color')} />
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" loading={loading}>
              {editingVehicle ? 'Actualizar' : 'Guardar'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}