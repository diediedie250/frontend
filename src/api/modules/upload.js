import http from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { isMockMode } from '@/api/mockStorage'

function buildMockPath(dir, fileName = 'file.png') {
  const suffix = fileName.includes('.') ? fileName.split('.').pop() : 'png'
  const path = `media/${dir}/${Date.now()}-${Math.random().toString(36).slice(2)}.${suffix}`
  return { path, url: `/${path}` }
}

async function uploadByEndpoint(endpoint, dir, file) {
  if (isMockMode()) {
    return buildMockPath(dir, file?.name)
  }
  const formData = new FormData()
  formData.append('file', file)
  return http.post(endpoint, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
}

export async function uploadAvatarApi(file) {
  return uploadByEndpoint(ENDPOINTS.UPLOAD_AVATAR, 'avatars', file)
}

export async function uploadCertificateApi(file) {
  return uploadByEndpoint(ENDPOINTS.UPLOAD_CERTIFICATE, 'certificates', file)
}

export async function uploadFeedbackImageApi(file) {
  return uploadByEndpoint(ENDPOINTS.UPLOAD_FEEDBACK, 'feedbacks', file)
}
