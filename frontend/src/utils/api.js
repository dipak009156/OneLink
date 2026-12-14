import axios from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

let tokenProvider = null

export function setAuthTokenProvider(fn) {
  tokenProvider = typeof fn === 'function' ? fn : null
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use(async (config) => {
  config.headers = config.headers || {}

  if (!config.headers.Authorization && tokenProvider) {
    try {
      const token = await tokenProvider()
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    } catch {
      // Public routes proceed without Authorization header
    }
  }

  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    // Let the browser set the multipart/form-data boundary automatically
    delete config.headers['Content-Type']
  }

  return config
})

export default apiClient
