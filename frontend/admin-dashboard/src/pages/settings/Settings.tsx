import { useEffect, useState } from 'react'
import { Save, RefreshCw, Wifi, Cpu, HardDrive, Printer, Shield } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Card } from '../../components/ui/Card'
import { api } from '../../services/api'
import { get_hardware_manager } from '../../services/api'

const settingsSchema = z.object({
  parking_name: z.string().min(1),
  ticket_prefix: z.string().min(1),
  currency: z.string().min(3).max(3),
  timezone: z.string().min(1),
  anpr_enabled: z.boolean(),
  rfid_enabled: z.boolean(),
  barrier_auto_close_seconds: z.number().min(1).max(60),
})

type SettingsForm = z.infer<typeof settingsSchema>

export function Settings() {
  const [config, setConfig] = useState<Record<string, string>>({})
  const [hardwareStatus, setHardwareStatus] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const { register, handleSubmit, reset, formState: { errors }, setValue, watch } = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
  })

  const fetchConfig = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'}/system-config`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      })
      if (response.ok) {
        const data = await response.json()
        const configMap: Record<string, string> = {}
        data.forEach((item: any) => { configMap[item.key] = item.value })
        setConfig(configMap)
        reset({
          parking_name: configMap.parking_name || 'Estacionamiento Privado',
          ticket_prefix: configMap.ticket_prefix || 'PK',
          currency: configMap.currency || 'MXN',
          timezone: configMap.timezone || 'America/Mexico_City',
          anpr_enabled: configMap.anpr_enabled === 'true',
          rfid_enabled: configMap.rfid_enabled === 'true',
          barrier_auto_close_seconds: parseInt(configMap.barrier_auto_close_seconds || '10'),
        })
      }
    } catch (error) {
      console.error('Error loading config:', error)
    }
  }

  const fetchHardwareStatus = async () => {
    try {
      const status = await api.getHardwareStatus()
      setHardwareStatus(status)
    } catch (error) {
      console.error('Error loading hardware status:', error)
    }
  }

  useEffect(() => {
    fetchConfig()
    fetchHardwareStatus()
  }, [])

  const onSubmit = async (data: SettingsForm) => {
    setSaving(true)
    try {
      const updates = Object.entries(data).map(([key, value]) => ({
        key,
        value: String(value),
      }))
      
      for (const update of updates) {
        await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'}/system-config/${update.key}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(update),
        })
      }
      
      toast.success('Configuración guardada')
      fetchConfig()
    } catch (error) {
      toast.error('Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configuración</h1>
        <p className="text-gray-500">Parámetros del sistema y estado del hardware</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card header={<h2 className="text-lg font-semibold">Configuración General</h2>}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input label="Nombre del estacionamiento" error={errors.parking_name?.message} {...register('parking_name')} />
            <Input label="Prefijo de ticket" error={errors.ticket_prefix?.message} {...register('ticket_prefix')} />
            <Select
              label="Moneda"
              options={[
                { value: 'MXN', label: 'MXN - Peso Mexicano' },
                { value: 'USD', label: 'USD - Dólar Americano' },
                { value: 'EUR', label: 'EUR - Euro' },
                { value: 'ARS', label: 'ARS - Peso Argentino' },
                { value: 'CLP', label: 'CLP - Peso Chileno' },
                { value: 'COP', label: 'COP - Peso Colombiano' },
                { value: 'PEN', label: 'PEN - Sol Peruano' },
              ]}
              error={errors.currency?.message}
              {...register('currency')}
            />
            <Select
              label="Zona horaria"
              options={[
                { value: 'America/Mexico_City', label: 'America/Mexico_City (CDMX)' },
                { value: 'America/Argentina/Buenos_Aires', label: 'America/Argentina/Buenos_Aires' },
                { value: 'America/Santiago', label: 'America/Santiago' },
                { value: 'America/Bogota', label: 'America/Bogota' },
                { value: 'America/Lima', label: 'America/Lima' },
                { value: 'UTC', label: 'UTC' },
              ]}
              error={errors.timezone?.message}
              {...register('timezone')}
            />
            <div className="flex items-center">
              <input type="checkbox" id="anpr_enabled" {...register('anpr_enabled')} className="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <label htmlFor="anpr_enabled" className="ml-2 text-sm text-gray-700">Reconocimiento de placas (ANPR)</label>
            </div>
            <div className="flex items-center">
              <input type="checkbox" id="rfid_enabled" {...register('rfid_enabled')} className="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <label htmlFor="rfid_enabled" className="ml-2 text-sm text-gray-700">Lectores RFID habilitados</label>
            </div>
            <Input
              label="Cierre automático barrera (segundos)"
              type="number"
              min="1"
              max="60"
              error={errors.barrier_auto_close_seconds?.message}
              {...register('barrier_auto_close_seconds', { valueAsNumber: true })}
            />
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <Button type="submit" loading={saving}>
                <Save className="w-4 h-4 mr-2" />
                Guardar
              </Button>
            </div>
          </form>
        </Card>

        <Card header={<h2 className="text-lg font-semibold">Estado del Hardware</h2>}>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg"><Cpu className="w-5 h-5 text-blue-600" /></div>
                <div>
                  <p className="font-medium">Backend API</p>
                  <p className="text-sm text-gray-500">Conectado</p>
                </div>
              </div>
              <span className="badge badge-green">Online</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg"><HardDrive className="w-5 h-5 text-green-600" /></div>
                <div>
                  <p className="font-medium">Base de Datos</p>
                  <p className="text-sm text-gray-500">PostgreSQL</p>
                </div>
              </div>
              <span className="badge badge-green">Conectada</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg"><Wifi className="w-5 h-5 text-purple-600" /></div>
                <div>
                  <p className="font-medium">Redis Cache</p>
                  <p className="text-sm text-gray-500">Sesiones y colas</p>
                </div>
              </div>
              <span className="badge badge-green">Activo</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-lg"><Shield className="w-5 h-5 text-orange-600" /></div>
                <div>
                  <p className="font-medium">ANPR Service</p>
                  <p className="text-sm text-gray-500">Plate Recognizer</p>
                </div>
              </div>
              <span className={hardwareStatus?.anpr_available ? 'badge badge-green' : 'badge badge-gray'}>
                {hardwareStatus?.anpr_available ? 'Disponible' : 'No configurado'}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 rounded-lg"><Printer className="w-5 h-5 text-indigo-600" /></div>
                <div>
                  <p className="font-medium">Impresora</p>
                  <p className="text-sm text-gray-500">{hardwareStatus?.printers?.join(', ') || 'No detectada'}</p>
                </div>
              </div>
              <span className={hardwareStatus?.printers?.length ? 'badge badge-green' : 'badge badge-gray'}>
                {hardwareStatus?.printers?.length ? 'Conectada' : 'No detectada'}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-pink-100 rounded-lg"><Cpu className="w-5 h-5 text-pink-600" /></div>
                <div>
                  <p className="font-medium">Barreras GPIO</p>
                  <p className="text-sm text-gray-500">{Object.keys(hardwareStatus?.barriers || {}).join(', ') || 'No configuradas'}</p>
                </div>
              </div>
              <span className={Object.keys(hardwareStatus?.barriers || {}).length ? 'badge badge-green' : 'badge badge-gray'}>
                {Object.keys(hardwareStatus?.barriers || {}).length ? 'Configuradas' : 'No configuradas'}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-100 rounded-lg"><Wifi className="w-5 h-5 text-teal-600" /></div>
                <div>
                  <p className="font-medium">RFID Readers</p>
                  <p className="text-sm text-gray-500">{hardwareStatus?.rfid_readers?.join(', ') || 'No detectados'}</p>
                </div>
              </div>
              <span className={hardwareStatus?.rfid_readers?.length ? 'badge badge-green' : 'badge badge-gray'}>
                {hardwareStatus?.rfid_readers?.length ? 'Conectados' : 'No detectados'}
              </span>
            </div>

            <Button variant="secondary" className="w-full" onClick={fetchHardwareStatus}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Actualizar Estado
            </Button>
          </div>
        </Card>

        <Card header={<h2 className="text-lg font-semibold">Información del Sistema</h2>}>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Versión</span>
              <span className="font-mono">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Entorno</span>
              <span className="font-mono">On-premise</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Modo Hardware</span>
              <span className="font-mono">{hardwareStatus?.mock_mode ? 'Simulación (Mock)' : 'Real'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Base de Datos</span>
              <span className="font-mono">PostgreSQL 16</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Cache</span>
              <span className="font-mono">Redis 7</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">API Docs</span>
              <a href="/docs" target="_blank" rel="noopener" className="text-primary-600 hover:underline text-sm">/docs</a>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}