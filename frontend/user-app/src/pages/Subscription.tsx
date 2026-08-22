import { useEffect, useState } from 'react'
import { CreditCard, Calendar, CheckCircle, AlertCircle, Plus, Loader2 } from 'lucide-react'
import { format } from 'date-fns'
import { api } from '../services/api'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import type { Subscription, Tariff } from '../types'
import toast from 'react-hot-toast'

export function Subscription() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [tariffs, setTariffs] = useState<Tariff[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    try {
      const [subsData, tariffsData] = await Promise.all([
        api.getMySubscriptions(),
        api.getTariffs(),
      ])
      setSubscriptions(subsData)
      setTariffs(tariffsData.filter(t => t.is_active))
    } catch (error) {
      toast.error('Error al cargar suscripciones')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const getStatus = (sub: Subscription) => {
    const now = new Date()
    const start = new Date(sub.start_date)
    const end = new Date(sub.end_date)
    
    if (!sub.is_active) return { label: 'Cancelada', icon: AlertCircle, color: 'gray' as const }
    if (now < start) return { label: 'Pendiente', icon: Clock, color: 'yellow' as const }
    if (now > end) return { label: 'Expirada', icon: AlertCircle, color: 'red' as const }
    return { label: 'Activa', icon: CheckCircle, color: 'green' as const }
  }

  if (loading) {
    return (
      <div className="p-4 space-y-4">
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-gray-200 rounded-2xl" />
        </div>
      </div>
    )
  }

  const activeSubscription = subscriptions.find(s => {
    const now = new Date()
    const start = new Date(s.start_date)
    const end = new Date(s.end_date)
    return s.is_active && now >= start && now <= end
  })

  return (
    <div className="p-4 space-y-6 pb-24">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mi Suscripción</h1>
        <p className="text-gray-500">Accesos mensuales y abonos</p>
      </div>

      {activeSubscription ? (
        <Card className="bg-primary-50 border-primary-200">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-sm text-primary-700">Suscripción Activa</p>
              <p className="font-mono font-medium text-xl">{activeSubscription.vehicle.plate}</p>
            </div>
            <div className="text-right">
              {(() => {
                const status = getStatus(activeSubscription)
                const Icon = status.icon
                return (
                  <span className={`badge badge-${status.color}`}>
                    <Icon className="w-3 h-3 mr-1" />
                    {status.label}
                  </span>
                )
              })()}
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="text-sm text-gray-500">Tarifa</p>
              <p className="font-medium">{activeSubscription.tariff.name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Vencimiento</p>
              <p className="font-medium">{format(new Date(activeSubscription.end_date), 'dd/MM/yyyy')}</p>
            </div>
            <div className="col-span-2">
              <p className="text-sm text-gray-500">Renovación automática</p>
              <p className="font-medium">{activeSubscription.auto_renew ? 'Activada' : 'Desactivada'}</p>
            </div>
          </div>
          
          <div className="p-3 bg-primary-100 rounded-xl">
            <p className="text-sm text-primary-700">
              <CreditCard className="w-4 h-4 inline mr-1" />
              Acceso ilimitado al estacionamiento mientras la suscripción esté activa
            </p>
          </div>
        </Card>
      ) : (
        <Card className="text-center py-12">
          <CreditCard className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Sin suscripción activa</h3>
          <p className="text-gray-500 mb-6">Obtén acceso ilimitado con una suscripción mensual</p>
        </Card>
      )}

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Todas mis suscripciones</h2>
        {subscriptions.length === 0 ? (
          <Card className="text-center py-8">
            <p className="text-gray-500">No tienes suscripciones registradas</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {subscriptions.map(sub => {
              const status = getStatus(sub)
              const Icon = status.icon
              return (
                <Card key={sub.id}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                        <CreditCard className="w-6 h-6 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-mono font-medium">{sub.vehicle.plate}</p>
                        <p className="text-sm text-gray-500">{sub.tariff.name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`badge badge-${status.color} mb-1`}>
                        <Icon className="w-3 h-3 mr-1" />
                        {status.label}
                      </span>
                      <p className="text-xs text-gray-500">
                        {format(new Date(sub.start_date), 'dd/MM')} - {format(new Date(sub.end_date), 'dd/MM/yyyy')}
                      </p>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {tariffs.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Tarifas disponibles</h2>
          <div className="space-y-3">
            {tariffs.map(tariff => (
              <Button
                key={tariff.id}
                variant="secondary"
                className="w-full justify-between h-20"
              >
                <div>
                  <p className="font-medium">{tariff.name}</p>
                  <p className="text-sm text-gray-500 capitalize">{tariff.vehicle_type}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-gray-900">
                    ${tariff.price_per_month?.toFixed(2) || tariff.price_per_hour.toFixed(2)}
                  </p>
                  <p className="text-xs text-gray-500">/mes</p>
                </div>
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}