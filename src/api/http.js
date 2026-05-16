import axios from 'axios'
import { message } from 'ant-design-vue'
import { normalizeMediaUrls } from '@/utils/media'

const TOKEN_KEY = 'tutor_token'

export const apiBaseURL = import.meta.env.VITE_BASE_URL || '{{baseURL}}'

const http = axios.create({
  baseURL: apiBaseURL,
  timeout: 15000,
})

http.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

http.interceptors.response.use(
  (response) => normalizeMediaUrls(response.data),
  (error) => {
    const serverMsg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.response?.data?.detail
    const fallbackMsg = error?.message || '请求失败，请稍后重试'
    const finalMsg = serverMsg || fallbackMsg

    if (!error?.config?.silent) {
      message.error(finalMsg)
    }

    if (error?.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem('tutor_user')
    }

    return Promise.reject(error)
  },
)

export default http
