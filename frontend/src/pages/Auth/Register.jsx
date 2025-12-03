import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { Eye, EyeOff } from 'lucide-react'

export default function Register() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm()
  const { register: registerUser } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const watchRole = watch('role', 'collaborator')

  const onSubmit = async (data) => {
    setIsLoading(true)
    setErrorMessage('')
    console.log('Register form data:', data)
    
    try {
      // Clear any existing auth to avoid using a stale token during registration
      localStorage.removeItem('token')
      localStorage.removeItem('user')

      const res = await registerUser(data)
      console.log(' Registration successful:', res)
      
      // If backend returned a token, user is already authenticated
      if (res && res.token) {
        console.log(' Token received, navigating to dashboard')
        navigate('/dashboard')
      } else {
        // Otherwise redirect to login so user can authenticate
        console.log('  No token, navigating to login')
        navigate('/login')
      }
    } catch (error) {
      console.error('❌ Register error:', error)
      console.error('❌ Error response:', error.response?.data)
      
      // Handle validation errors
      if (error.response?.data?.errors) {
        const errors = error.response.data.errors
        const errorMessages = Object.values(errors).flat().join(', ')
        setErrorMessage(errorMessages)
      } else {
        setErrorMessage(error.response?.data?.message || t('registration_failed'))
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-50 to-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="p-6 sm:p-8">
            <div className="flex items-center justify-center mb-6">
              <div className="h-12 w-12 rounded-lg bg-brand-gradient flex items-center justify-center text-white font-bold">P</div>
            </div>
            <h2 className="text-center text-2xl font-extrabold text-gray-900">{t('create_account_title')}</h2>
            <p className="mt-2 text-center text-sm text-gray-500">{t('join_patrimon')}</p>

            <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700">{t('full_name')}</label>
                  <input id="name" type="text" {...register('name', { required: t('name_required') })} className="input mt-1" placeholder={t('example_name')} />
                  {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">{t('email_label')}</label>
                  <input id="email" type="email" {...register('email', { required: t('email_required') })} className="input mt-1" placeholder={t('example_email')} />
                  {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
                </div>

                <div>
                  <label htmlFor="role" className="block text-sm font-medium text-gray-700">{t('role')}</label>
                  <select id="role" {...register('role', { required: t('role_required') })} className="input mt-1">
                    <option value="admin">{t('admin')}</option>
                    <option value="super_admin">{t('super_admin')}</option>
                  </select>
                  {errors.role && <p className="mt-1 text-sm text-red-600">{errors.role.message}</p>}
                  <p className="mt-1 text-xs text-gray-500">{t('collaborator_note')}</p>
                </div>

                {(watchRole === 'admin' || watchRole === 'super_admin') && (
                  <div>
                    <label htmlFor="company_name" className="block text-sm font-medium text-gray-700">{t('company_name')} {watchRole === 'super_admin' && <span className="text-gray-500 text-xs">{t('optional')}</span>}</label>
                    <input id="company_name" type="text" {...register('company_name', { required: watchRole === 'admin' ? t('company_name_required') : false })} className="input mt-1" placeholder={watchRole === 'super_admin' ? t('leave_empty_auto') : t('example_company')} />
                    {errors.company_name && <p className="mt-1 text-sm text-red-600">{errors.company_name.message}</p>}
                  </div>
                )}

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700">{t('password_label')}</label>
                  <div className="relative">
                    <input id="password" type={showPassword ? "text" : "password"} {...register('password', { required: t('password_required'), minLength: { value: 8, message: 'Minimum 8 characters' } })} className="input mt-1 pr-10" placeholder="••••••••" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700">{showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                  </div>
                  {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>}
                </div>

                <div>
                  <label htmlFor="password_confirmation" className="block text-sm font-medium text-gray-700">{t('confirm_password')}</label>
                  <div className="relative">
                    <input id="password_confirmation" type={showPasswordConfirmation ? "text" : "password"} {...register('password_confirmation', { required: 'Confirmation is required', validate: (val) => { if (watch('password') !== val) { return t('passwords_do_not_match') } } })} className="input mt-1 pr-10" placeholder="••••••••" />
                    <button type="button" onClick={() => setShowPasswordConfirmation(!showPasswordConfirmation)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700">{showPasswordConfirmation ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                  </div>
                  {errors.password_confirmation && <p className="mt-1 text-sm text-red-600">{errors.password_confirmation.message}</p>}
                </div>
              </div>

              <div>
                <button type="submit" disabled={isLoading} className="btn btn-primary w-full disabled:opacity-50">{isLoading ? t('signing_up') : t('sign_up')}</button>
              </div>

              {errorMessage && (
                <div className="rounded-md bg-red-50 p-4">
                  <p className="text-sm text-red-800 text-center">{errorMessage}</p>
                </div>
              )}
            </form>
          </div>
          <div className="bg-gray-50 px-6 py-4 text-center">
            <p className="text-sm text-gray-700">{t('already_have_account')} <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">{t('sign_in_button')}</Link></p>
          </div>
        </div>
      </div>
    </div>
  )
}
