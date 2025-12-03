import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { Building2, Mail, User, Phone, Briefcase, Calendar, CheckCircle } from 'lucide-react'

export default function Profile() {
  const { user } = useAuth()
  const { t, language } = useLanguage()

  if (!user) return (
    <div className="py-10 text-center">
      <p className="text-gray-500">{t('user_not_connected')}</p>
    </div>
  )

  const formatDate = (dateString) => {
    if (!dateString) return t('not_available')
    return new Date(dateString).toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div className="py-6">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-sm p-8">
        <div className="flex items-center space-x-4 pb-6 border-b border-gray-200">
          <div className="h-20 w-20 rounded-full bg-brand-gradient flex items-center justify-center text-white font-semibold text-3xl shadow-lg">
            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <h2 className="text-3xl font-bold text-gray-900">{user.name}</h2>
            <p className="text-base text-gray-600 mt-1">{user.email}</p>
            <div className="mt-2 flex items-center space-x-4 text-sm">
              <div className="flex items-center space-x-2">
                <User className="w-4 h-4 text-gray-400" />
                <span className="capitalize font-medium text-gray-700">{(user.roles && user.roles[0] && user.roles[0].name?.replace('_', ' ')) || 'Collaborator'}</span>
              </div>
              {user.status && (
                <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                  user.status === 'active' ? 'bg-green-100 text-green-800' :
                  user.status === 'invited' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {user.status === 'active' ? t('status_active') : user.status === 'invited' ? t('status_invited') : user.status}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('personal_info_title')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="px-4 py-3 border rounded-lg bg-gray-50">
              <div className="flex items-center space-x-3 text-gray-700">
                <Mail className="w-5 h-5 text-gray-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-500">{t('email_label')}</div>
                  <div className="text-base text-gray-900 mt-0.5">{user.email}</div>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border rounded-lg bg-gray-50">
              <div className="flex items-center space-x-3 text-gray-700">
                <Phone className="w-5 h-5 text-gray-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-500">{t('phone_label')}</div>
                  <div className="text-base text-gray-900 mt-0.5">{user.phone || <span className="text-gray-400 italic">{t('not_defined')}</span>}</div>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border rounded-lg bg-gray-50">
              <div className="flex items-center space-x-3 text-gray-700">
                <Briefcase className="w-5 h-5 text-gray-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-500">{t('position_label')}</div>
                  <div className="text-base text-gray-900 mt-0.5">{user.position || <span className="text-gray-400 italic">{t('not_defined')}</span>}</div>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border rounded-lg bg-gray-50">
              <div className="flex items-center space-x-3 text-gray-700">
                <Building2 className="w-5 h-5 text-gray-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-500">{t('company_label')}</div>
                  <div className="text-base text-gray-900 mt-0.5">{user.company?.name || <span className="text-gray-400 italic">{t('not_assigned')}</span>}</div>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border rounded-lg bg-gray-50">
              <div className="flex items-center space-x-3 text-gray-700">
                <Calendar className="w-5 h-5 text-gray-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-500">{t('created_at_label')}</div>
                  <div className="text-base text-gray-900 mt-0.5">{formatDate(user.created_at)}</div>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border rounded-lg bg-gray-50">
              <div className="flex items-center space-x-3 text-gray-700">
                <CheckCircle className="w-5 h-5 text-gray-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-500">{t('status_label')}</div>
                  <div className="text-base text-gray-900 mt-0.5 capitalize">{user.status === 'active' ? t('status_active') : user.status || t('status_unknown')}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {user.roles && user.roles.length > 0 && (
          <div className="mt-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('roles_permissions_title')}</h3>
            <div className="px-4 py-3 border rounded-lg bg-gray-50">
              <div className="flex items-center space-x-3 text-gray-700">
                <User className="w-5 h-5 text-gray-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-500">{t('main_role_label')}</div>
                  <div className="text-base text-gray-900 mt-0.5 capitalize">{user.roles[0].name?.replace('_', ' ')}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
