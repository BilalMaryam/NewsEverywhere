import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// News Service
export const newsService = {
  getFeaturedArticles: () => api.get('/articles/featured'),
  
  getLatestArticles: async (page = 1, limit = 10) => {
    const response = await api.get(`/articles?page=${page}&limit=${limit}`)
    return response.articles || []
  },
  
  getArticleById: (id) => api.get(`/articles/${id}`),
  
  getArticlesByCategory: async (slug, page = 1) => {
    const response = await api.get(`/articles/category/${slug}?page=${page}`)
    return response.articles || []
  },
  
  getRelatedArticles: (id) => api.get(`/articles/${id}/related`),
  
  searchArticles: (query) => api.get(`/articles/search?q=${encodeURIComponent(query)}`),
  
  getCategories: () => api.get('/categories')
}

// Auth Service
export const authService = {
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials)
    if (response.token) {
      localStorage.setItem('token', response.token)
      localStorage.setItem('user', JSON.stringify(response.user))
      // Dispatch custom event to notify components of auth change
      window.dispatchEvent(new Event('authChange'))
    }
    return response
  },
  
  register: (userData) => api.post('/auth/register', userData),
  
  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    // Dispatch custom event to notify components of auth change
    window.dispatchEvent(new Event('authChange'))
    window.location.href = '/'
  },
  
  getCurrentUser: () => {
    const user = localStorage.getItem('user')
    return user ? JSON.parse(user) : null
  },
  
  isAuthenticated: () => Boolean(localStorage.getItem('token'))
}

// Admin Service
export const adminService = {
  // Articles
  getArticles: (filter = 'all') => api.get(`/admin/articles?filter=${filter}`),
  getArticle: (id) => api.get(`/admin/articles/${id}`),
  createArticle: (data) => api.post('/admin/articles', data),
  updateArticle: (id, data) => api.put(`/admin/articles/${id}`, data),
  deleteArticle: (id) => api.delete(`/admin/articles/${id}`),
  
  // Categories
  getCategories: () => api.get('/admin/categories'),
  createCategory: (data) => api.post('/admin/categories', data),
  updateCategory: (id, data) => api.put(`/admin/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`),
  
  // Users
  getUsers: (filter = 'all') => api.get(`/admin/users?filter=${filter}`),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`)
}

export default api












