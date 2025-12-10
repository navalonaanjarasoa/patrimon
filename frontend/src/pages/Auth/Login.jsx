 import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { Eye, EyeOff } from 'lucide-react'

export default function Login() {
  const { register, handleSubmit, formState: { errors }, reset } = useForm()
  const { login } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // Effet pour faire disparaître le message d'erreur après 1 minute
  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => {
        setErrorMessage('')
      }, 4000) //

      return () => clearTimeout(timer)
    }
  }, [errorMessage])

  const onSubmit = async (data) => {
    setIsLoading(true)
    setErrorMessage('')
    console.log(' Attempting login with:', { email: data.email })
    
    try {
      const result = await login(data)
      console.log(' Login successful:', result)
      console.log(' User data:', result.user)
      console.log(' Token received:', result.token ? 'Yes' : 'No')
      console.log('Companies:', result.user?.companies)
      console.log(' Roles:', result.user?.roles)
      
      // Verify localStorage
      const storedToken = localStorage.getItem('token')
      const storedUser = localStorage.getItem('user')
      console.log(' Token stored in localStorage:', storedToken ? 'Yes' : 'No')
      console.log(' User stored in localStorage:', storedUser ? 'Yes' : 'No')
      
      navigate('/dashboard')
    } catch (error) {
      console.error('❌ Login error:', error)
      console.error('❌ Error response:', error.response?.data)
      console.error('❌ Error status:', error.response?.status)
      setErrorMessage(error.response?.data?.message || t('login_error'))
      // Vider les champs après l'erreur
      reset()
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
            <h2 className="text-center text-2xl font-extrabold text-gray-900">{t('sign_in_title')}</h2>
            <p className="mt-2 text-center text-sm text-gray-500">{t('app_subtitle')}</p>

            <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="email" className="sr-only">{t('email_label')}</label>
                  <input
                    id="email"
                    type="email"
                    {...register('email', { required: t('email_required') })}
                    className="input"
                    placeholder={t('email_placeholder')}
                  />
                  {errors.email && (
                    <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className="sr-only">{t('password_label')}</label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      {...register('password', { required: t('password_required') })}
                      className="input pr-10"
                      placeholder={t('password_placeholder')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <Link to="/forgot-password" className="font-medium text-primary-600 hover:text-primary-500">{t('forgot_password')}</Link>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {isLoading ? t('signing_in') : t('sign_in_button')}
                </button>
              </div>

              {errorMessage && (
                <div className="rounded-md bg-red-50 p-4">
                  <p className="text-sm text-red-800 text-center">{errorMessage}</p>
                </div>
              )}
            </form>
          </div>
          <div className="bg-gray-50 px-6 py-4 text-center">
            <p className="text-sm text-gray-700">{t('dont_have_account')} <Link to="/register" className="font-medium text-primary-600 hover:text-primary-500">{t('sign_up')}</Link></p>
          </div>
        </div>
      </div>
    </div>
  )
}
