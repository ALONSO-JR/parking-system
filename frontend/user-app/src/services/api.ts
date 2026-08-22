import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import type { User, Vehicle, Ticket, Subscription, Tariff } from '../types'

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

  async getMyVehicles(): Promise<Vehicle[]> {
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

  async getActiveTickets(): Promise<Ticket[]> {
    const response = await this.client.get('/parking/active')
    return response.data
  }

  async getMyActiveTickets(): Promise<Ticket[]> {
    const response = await this.client.get('/parking/active')
    return response.data
  }

  async getMySubscriptions(): Promise<Subscription[]> {
    const response = await this.client.get('/subscriptions')
    return response.data
  }

  async getTariffs(): Promise<Tariff[]> {
    const response = await this.client.get('/tariffs?active_only=true')
    return response.data
  }
}

export const api = new ApiClient()