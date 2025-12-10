import api from './api'

export const authService = {
  register: async (data) => {
    const response = await api.post('/auth/register', data)
    if (response.data.token) {
      localStorage.setItem('token', response.data.token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }
    return response.data
  },

  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials)
    if (response.data.token) {
      localStorage.setItem('token', response.data.token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }
    return response.data
  },

  logout: async () => {
    await api.post('/auth/logout')
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  },

  getCurrentUser: async () => {
    const response = await api.get('/auth/me')
    return response.data.user
  },

  forgotPassword: async (email) => {
    const response = await api.post('/auth/forgot-password', { email })
    return response.data
  },

  resetPassword: async (data) => {
    const response = await api.post('/auth/reset-password', data)
    return response.data
  },
}

export const assetService = {
  getAll: async (params = {}) => {
    const response = await api.get(`/assets`, { params })
    return response.data
  },

  getById: async (id) => {
    const response = await api.get(`/assets/${id}`)
    // Backend returns { asset: {...}, depreciation: {...} } for the show route.
    // Normalize to return the asset object directly so components can use it
    // without needing to check for a nested "asset" key.
    return response.data && response.data.asset ? response.data.asset : response.data
  },

  create: async (data) => {
    const response = await api.post(`/assets`, data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(`/assets/${id}`, data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(`/assets/${id}`)
    return response.data
  },

  getDepreciation: async (id) => {
    const response = await api.get(`/assets/${id}/depreciation`)
    return response.data
  },

  uploadAttachment: async (id, file) => {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post(`/assets/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },
}

export const maintenanceService = {
  getSchedules: async (params = {}) => {
    const response = await api.get(`/maintenance/schedules`, { params })
    return response.data
  },

  createSchedule: async (data) => {
    const response = await api.post('/maintenance/schedules', data)
    return response.data
  },

  updateSchedule: async (id, data) => {
    const response = await api.put(`/maintenance/schedules/${id}`, data)
    return response.data
  },

  deleteSchedule: async (id) => {
    const response = await api.delete(`/maintenance/schedules/${id}`)
    return response.data
  },

  getHistory: async (params = {}) => {
    const response = await api.get('/maintenance/history', { params })
    return response.data
  },

  createHistory: async (data) => {
    const response = await api.post('/maintenance/history', data)
    return response.data
  },

  deleteHistory: async (id) => {
    const response = await api.delete(`/maintenance/history/${id}`)
    return response.data
  },

  getDueSchedules: async () => {
    const response = await api.get('/maintenance/schedules/due')
    return response.data
  },
}

export const inventoryService = {
  getCampaigns: async (companyId) => {
    const response = await api.get(`/companies/${companyId}/inventory/campaigns`)
    return response.data
  },

  createCampaign: async (data) => {
    const response = await api.post('/inventory/campaigns', data)
    return response.data
  },

  getCampaign: async (id) => {
    const response = await api.get(`/inventory/campaigns/${id}`)
    return response.data
  },

  updateCampaign: async (id, data) => {
    const response = await api.put(`/inventory/campaigns/${id}`, data)
    return response.data
  },

  createItem: async (campaignId, data) => {
    const response = await api.post(`/inventory/campaigns/${campaignId}/items`, data)
    return response.data
  },

  updateItem: async (id, data) => {
    const response = await api.put(`/inventory/items/${id}`, data)
    return response.data
  },

  getReport: async (campaignId) => {
    const response = await api.get(`/inventory/campaigns/${campaignId}/report`)
    return response.data
  },
}

export const tcoService = {
  getAll: async () => {
    const response = await api.get('/tco')
    return response.data
  },

  getByAsset: async (assetId) => {
    const response = await api.get(`/assets/${assetId}/tco`)
    return response.data
  },

  create: async (assetId, data) => {
    const response = await api.post(`/assets/${assetId}/tco`, data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(`/tco/${id}`, data)
    return response.data
  },

  getSummary: async () => {
    const response = await api.get('/tco/summary')
    return response.data
  },
}

export const companyService = {
  getAll: async () => {
    const response = await api.get('/companies')
    return response.data
  },

  getById: async (id) => {
    const response = await api.get(`/companies/${id}`)
    return response.data
  },

  getUsers: async (id) => {
    const response = await api.get(`/companies/${id}/users`)
    return response.data
  },

  getCategories: async (id) => {
    const response = await api.get(`/companies/${id}/categories`)
    return response.data
  },

  getLocations: async (id) => {
    const response = await api.get(`/companies/${id}/locations`)
    return response.data
  },

  create: async (data) => {
    const response = await api.post('/companies', data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(`/companies/${id}`, data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(`/companies/${id}`)
    return response.data
  },
}

export const dashboardService = {
  getStats: async (params = {}) => {
    const response = await api.get('/dashboard/stats', { params })
    return response.data
  },
}

export const categoryService = {
  getAll: async (params = {}) => {
    const response = await api.get('/categories', { params })
    return response.data
  },

  getById: async (id) => {
    const response = await api.get(`/categories/${id}`)
    return response.data
  },

  create: async (data) => {
    const response = await api.post('/categories', data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(`/categories/${id}`, data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(`/categories/${id}`)
    return response.data
  },
}

export const locationService = {
  getAll: async (params = {}) => {
    const response = await api.get('/locations', { params })
    return response.data
  },

  getById: async (id) => {
    const response = await api.get(`/locations/${id}`)
    return response.data
  },

  create: async (data) => {
    const response = await api.post('/locations', data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(`/locations/${id}`, data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(`/locations/${id}`)
    return response.data
  },
}

export const userService = {
  getAll: async (params = {}) => {
    const response = await api.get('/users', { params })
    return response.data
  },

  getById: async (id) => {
    const response = await api.get(`/users/${id}`)
    return response.data
  },

  create: async (data) => {
    const response = await api.post('/users', data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(`/users/${id}`, data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(`/users/${id}`)
    return response.data
  },

  updateProfile: async (data) => {
    const response = await api.put('/users/profile', data)
    return response.data
  },

  changePassword: async (data) => {
    const response = await api.put('/users/password', data)
    return response.data
  },

  assignPermissions: async (id, permissions) => {
    const response = await api.post(`/users/${id}/permissions`, { permissions })
    return response.data
  },

  resendInvite: async (id) => {
    const response = await api.post(`/users/${id}/resend-invite`)
    return response.data
  },

  getRolesAndPermissions: async () => {
    const response = await api.get('/roles-permissions')
    return response.data
  },
}
