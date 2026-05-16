import { apiBaseURL } from '@/api/http'

export function isMockMode() {
  return apiBaseURL.includes('{{baseURL}}') || import.meta.env.VITE_USE_MOCK === 'true'
}

export function readList(key, fallback = []) {
  const raw = localStorage.getItem(key)
  if (!raw) {
    localStorage.setItem(key, JSON.stringify(fallback))
    return [...fallback]
  }
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : [...fallback]
  } catch {
    return [...fallback]
  }
}

export function writeList(key, data) {
  localStorage.setItem(key, JSON.stringify(data))
}
