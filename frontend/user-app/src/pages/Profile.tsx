import { useState } from 'react'
import { User, Mail, Lock, LogOut, Bell, Shield, Palette, Smartphone } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuthStore } from '../store/authStore'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { Card } from '../components/Card'
import { Modal } from '../components/Modal'
import toast from 'react-hot-toast'

const profileSchema = z.object({
  full_name: z.string().min(2, 'Mínimo 2 caracteres').optional(),
  email: z.string().email('Email inválido').optional(),
})

const passwordSchema = z.object({
  current_password: z.string().min(1, 'Contraseña actual requerida'),
  new_password: z.string().min(8, 'Mínimo 8 caracteres'),
  confirm_password: z.string(),
}).refine(data => data.new_password === data.confirm_password, {
  message: 'Las contraseñas no coinciden',
  path: ['confirm_password'],
})

type ProfileForm = z.infer<typeof profileSchema>
type PasswordForm = z.infer<typeof passwordSchema>

export function Profile() {
  const { user, logout } = useAuthStore()
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [notifications, setNotifications] = useState(true)
  const [darkMode, setDarkMode] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name || '',
      email: user?.email || '',
    },
  })

  const { register: registerPassword, handleSubmit: handleSubmitPassword, reset: resetPassword, formState: { errors: passwordErrors } } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  })

  const onSubmitProfile = async (data: ProfileForm) => {
    toast.success('Perfil actualizado (simulado)')
  }

  const onSubmitPassword = async (data: PasswordForm) => {
    toast.success('Contraseña cambiada (simulado)')
    setPasswordModalOpen(false)
    resetPassword()
  }

  return (
    <div className="p-4 space-y-6 pb-24">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mi Perfil</h1>
        <p className="text-gray-500">Configuración de cuenta y preferencias</p>
      </div>

      <Card>
        <div className="flex items-center gap-4 mb-4">
          <div className="w-20 h-20 bg-primary-100 rounded-2xl flex items-center justify-center">
            <User className="w-10 h-10 text-primary-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{user?.full_name || 'Usuario'}</h2>
            <p className="text-gray-500">{user?.email}</p>
            <span className={`badge badge-${user?.role === 'admin' ? 'purple' : user?.role === 'operator' ? 'blue' : 'gray'}`}>
              {user?.role === 'admin' ? 'Administrador' : user?.role === 'operator' ? 'Operador' : 'Usuario'}
            </span>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Información Personal</h3>
        <form onSubmit={handleSubmit(onSubmitProfile)} className="space-y-4">
          <Input label="Nombre completo" error={errors.full_name?.message} {...register('full_name')} />
          <Input label="Email" type="email" error={errors.email?.message} {...register('email')} disabled />
          <div className="flex justify-end pt-4 border-t border-gray-100">
            <Button type="submit">Guardar cambios</Button>
          </div>
        </form>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Seguridad</h3>
          <Button variant="ghost" size="sm" onClick={() => setPasswordModalOpen(true)}>
            <Lock className="w-4 h-4 mr-1" />
            Cambiar contraseña
          </Button>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg"><Shield className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="font-medium">Autenticación de dos factores</p>
                <p className="text-sm text-gray-500">Desactivada</p>
              </div>
            </div>
            <Button variant="secondary" size="sm">Activar</Button>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg"><Smartphone className="w-5 h-5 text-green-600" /></div>
              <div>
                <p className="font-medium">Sesiones activas</p>
                <p className="text-sm text-gray-500">1 sesión actual</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="text-red-600">Cerrar otras</Button>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Preferencias</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg"><Bell className="w-5 h-5 text-purple-600" /></div>
              <div>
                <p className="font-medium">Notificaciones push</p>
                <p className="text-sm text-gray-500">Recibir alertas de entrada/salida</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={notifications} onChange={(e) => setNotifications(e.target.checked)} className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg"><Palette className="w-5 h-5 text-orange-600" /></div>
              <div>
                <p className="font-medium">Modo oscuro</p>
                <p className="text-sm text-gray-500">Tema oscuro para la app</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={darkMode} onChange={(e) => setDarkMode(e.target.checked)} className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>
        </div>
      </Card>

      <Card className="border-red-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg"><LogOut className="w-5 h-5 text-red-600" /></div>
            <div>
              <p className="font-medium text-red-600">Cerrar sesión</p>
              <p className="text-sm text-gray-500">Salir de tu cuenta</p>
            </div>
          </div>
          <Button variant="ghost" className="text-red-600" onClick={logout}>
            Cerrar sesión
          </Button>
        </div>
      </Card>

      <Modal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="Cambiar Contraseña"
      >
        <form onSubmit={handleSubmitPassword(onSubmitPassword)} className="space-y-4">
          <Input label="Contraseña actual" type="password" error={passwordErrors.current_password?.message} {...registerPassword('current_password')} />
          <Input label="Nueva contraseña" type="password" error={passwordErrors.new_password?.message} {...registerPassword('new_password')} />
          <Input label="Confirmar nueva contraseña" type="password" error={passwordErrors.confirm_password?.message} {...registerPassword('confirm_password')} />
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setPasswordModalOpen(false)}>Cancelar</Button>
            <Button type="submit">Cambiar</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}