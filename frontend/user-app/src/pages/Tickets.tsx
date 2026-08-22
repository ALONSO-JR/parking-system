import { useEffect, useState } from 'react'
import { TicketCheck, Clock, DollarSign, ArrowRight, CreditCard, History } from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import { api } from '../services/api'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import type { Ticket } from '../types'
import toast from 'react-hot-toast'

export function Tickets() {
  const [activeTickets, setActiveTickets] = useState<Ticket[]>([])
  const [historyTickets, setHistoryTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
  const [showPayment, setShowPayment] = useState(false)
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active')

  const fetchData = async () => {
    try {
      const data = await api.getMyActiveTickets()
      setActiveTickets(data)
      // In a real app, you'd have a separate history endpoint
      setHistoryTickets([])
    } catch (error) {
      toast.error('Error al cargar tickets')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  const calculateDuration = (entryTime: string) => {
    return formatDistanceToNow(new Date(entryTime), { addSuffix: true, locale: es })
  }

  const calculateFee = (entryTime: string): number => {
    const entry = new Date(entryTime)
    const now = new Date()
    const hours = Math.ceil((now.getTime() - entry.getTime()) / (1000 * 60 * 60))
    return hours * 20
  }

  const handleExit = async (ticketId: number) => {
    try {
      // In real app, call exit API
      toast.success('Salida registrada (simulado)')
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al registrar salida')
    }
  }

  const handlePayment = async (method: 'cash' | 'card' | 'mobile') => {
    if (!selectedTicket) return
    try {
      const amount = calculateFee(selectedTicket.entry_time)
      toast.success(`Pago de $${amount.toFixed(2)} con ${method} procesado (simulado)`)
      setShowPayment(false)
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Error al procesar pago')
    }
  }

  return (
    <div className="p-4 space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Mis Tickets</h1>
      </div>

      <div className="flex gap-2 bg-gray-100 rounded-xl p-1">
        <button
          onClick={() => setActiveTab('active')}
          className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'active' ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-600'
          }`}
        >
          <span className="flex items-center justify-center gap-1">
            <TicketCheck className="w-4 h-4" />
            Activos ({activeTickets.length})
          </span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'history' ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-600'
          }`}
        >
          <span className="flex items-center justify-center gap-1">
            <History className="w-4 h-4" />
            Historial
          </span>
        </button>
      </div>

      {activeTab === 'active' ? (
        activeTickets.length === 0 ? (
          <Card className="text-center py-12">
            <TicketCheck className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No tienes tickets activos</h3>
            <p className="text-gray-500">Cuando ingreses al estacionamiento, aparecerá tu ticket aquí</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {activeTickets.map(ticket => (
              <Card key={ticket.id} className="border-l-4 border-primary-500">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="badge badge-green">ACTIVO</span>
                      <p className="font-mono font-medium text-lg">{ticket.vehicle.plate}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <p className="text-gray-500">Entrada</p>
                        <p className="font-medium">{format(new Date(ticket.entry_time), 'dd/MM/yyyy HH:mm')}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Tiempo</p>
                        <p className="font-medium text-primary-600">{calculateDuration(ticket.entry_time)}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Tipo</p>
                        <p className="font-medium capitalize">{ticket.vehicle.vehicle_type}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Estimado</p>
                        <p className="font-bold text-lg text-gray-900">${calculateFee(ticket.entry_time).toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                  <Button variant="secondary" className="flex-1" onClick={() => { setSelectedTicket(ticket); setShowPayment(true); }}>
                    <CreditCard className="w-4 h-4 mr-1" />
                    Pagar
                  </Button>
                  <Button className="flex-1" onClick={() => handleExit(ticket.id)}>
                    <ArrowRight className="w-4 h-4 mr-1" />
                    Salida
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        <Card className="text-center py-12">
          <History className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Sin historial</h3>
          <p className="text-gray-500">Tus tickets anteriores aparecerán aquí</p>
        </Card>
      )}

      {showPayment && selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-end">
          <div className="w-full bg-white rounded-t-3xl shadow-xl p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Procesar Pago</h2>
              <button onClick={() => setShowPayment(false)} className="p-2 text-gray-400">
                ✕
              </button>
            </div>
            <Card className="bg-primary-50 border-primary-200 mb-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Placa</p>
                  <p className="font-mono font-medium text-lg">{selectedTicket.vehicle.plate}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Tiempo</p>
                  <p className="font-medium">{calculateDuration(selectedTicket.entry_time)}</p>
                </div>
              </div>
              <div className="text-center mt-4">
                <p className="text-sm text-primary-700">Total a pagar</p>
                <p className="text-3xl font-bold text-primary-600">${calculateFee(selectedTicket.entry_time).toFixed(2)}</p>
              </div>
            </Card>
            <div className="grid grid-cols-3 gap-3">
              <Button variant="secondary" className="h-20 flex flex-col justify-center gap-2" onClick={() => handlePayment('cash')}>
                <span className="text-2xl">💵</span>
                Efectivo
              </Button>
              <Button variant="secondary" className="h-20 flex flex-col justify-center gap-2" onClick={() => handlePayment('card')}>
                <CreditCard className="w-6 h-6 mx-auto mb-1" />
                Tarjeta
              </Button>
              <Button variant="secondary" className="h-20 flex flex-col justify-center gap-2" onClick={() => handlePayment('mobile')}>
                <span className="text-2xl">📱</span>
                Móvil
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}