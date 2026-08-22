import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import type { User, Vehicle, ParkingSpot, Ticket, Tariff, Subscription, Payment, DashboardStats, HardwareStatus, PlateResult, PaginatedResponse } from '../types'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

class ApiClient {
  private client: AxiosInstance
  private token: string | null = null

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    this.client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (this.token) {
        config.headers.Authorization = `Bearer ${this.token}`
      }
      return config
    })

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.clearToken()
          window.location.href = '/login'
        }
        return Promise.reject(error)
      }
    )
  }

  setToken(token: string) {
    this.token = token
    localStorage.setItem('token', token)
  }

  clearToken() {
    this.token = null
    localStorage.removeItem('token')
  }

  loadToken() {
    const token = localStorage.getItem('token')
    if (token) {
      this.token = token
    }
  }

  async login(email: string, password: string) {
    const response = await this.client.post('/auth/login', { email, password })
    this.setToken(response.data.access_token)
    return response.data
  }

  async getMe(): Promise<User> {
    const response = await this.client.get('/auth/me')
    return response.data
  }

  async getVehicles(): Promise<Vehicle[]> {
    const response = await this.client.get('/vehicles')
    return response.data
  }

  async createVehicle(data: Partial<Vehicle>): Promise<Vehicle> {
    const response = await this.client.post('/vehicles', data)
    return response.data
  }

  async updateVehicle(id: number, data: Partial<Vehicle>): Promise<Vehicle> {
    const response = await this.client.put(`/vehicles/${id}`, data)
    return response.data
  }

  async deleteVehicle(id: number): Promise<void> {
    await this.client.delete(`/vehicles/${id}`)
  }

  async searchVehicles(query: string): Promise<Vehicle[]> {
    const response = await this.client.get('/vehicles/search', { params: { q: query } })
    return response.data
  }

  async getParkingSpots(): Promise<ParkingSpot[]> {
    const response = await this.client.get('/parking/spots')
    return response.data
  }

  async getActiveTickets(vehicleId?: number): Promise<Ticket[]> {
    const response = await this.client.get('/parking/active', { params: { vehicle_id: vehicleId } })
    return response.data
  }

  async vehicleEntry(plate: string, spotId?: number): Promise<Ticket> {
    const response = await this.client.post('/parking/entry', { plate, spot_id: spotId })
    return response.data
  }

  async vehicleExit(ticketId: number): Promise<Ticket> {
    const response = await this.client.post(`/parking/exit/${ticketId}`)
    return response.data
  }

  async vehicleExitByPlate(plate: string): Promise<Ticket> {
    const response = await this.client.post(`/parking/exit-by-plate/${plate}`)
    return response.data
  }

  async processPayment(ticketId: number, amount: number, method: Payment['method']): Promise<Payment> {
    const response = await this.client.post('/parking/payment', { ticket_id: ticketId, amount, method })
    return response.data
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const response = await this.client.get('/parking/stats')
    return response.data
  }

  async getTariffs(): Promise<Tariff[]> {
    const response = await this.client.get('/tariffs')
    return response.data
  }

  async createTariff(data: Partial<Tariff>): Promise<Tariff> {
    const response = await this.client.post('/tariffs', data)
    return response.data
  }

  async updateTariff(id: number, data: Partial<Tariff>): Promise<Tariff> {
    const response = await this.client.put(`/tariffs/${id}`, data)
    return response.data
  }

  async deleteTariff(id: number): Promise<void> {
    await this.client.delete(`/tariffs/${id}`)
  }

  async getSubscriptions(): Promise<Subscription[]> {
    const response = await this.client.get('/subscriptions')
    return response.data
  }

  async createSubscription(data: { user_id: number; vehicle_id: number; tariff_id: number; start_date: string; end_date: string }): Promise<Subscription> {
    const response = await this.client.post('/subscriptions', data)
    return response.data
  }

  async cancelSubscription(id: number): Promise<void> {
    await this.client.delete(`/subscriptions/${id}`)
  }

  async checkSubscriptionAccess(plate: string): Promise<{ has_subscription: boolean }> {
    const response = await this.client.get(`/subscriptions/check-access/${plate}`)
    return response.data
  }

  async getHardwareStatus(): Promise<HardwareStatus> {
    const response = await this.client.get('/hardware/status')
    return response.data
  }

  async controlBarrier(barrier: string, action: string, duration?: number): Promise<{ success: boolean }> {
    const response = await this.client.post('/hardware/barrier', { barrier, action, duration })
    return response.data
  }

  async recognizePlate(file: File): Promise<{ results: PlateResult[] }> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await this.client.post('/hardware/anpr/recognize', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return response.data
  }
}

export const api = new ApiClient()