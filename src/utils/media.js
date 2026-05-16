const rawBaseURL = import.meta.env.VITE_BASE_URL || ''
const URL_FIELD_KEYS = new Set([
  'url',
  'avatarUrl',
  'credentialUrl',
  'credentialUrls',
  'screenshotUrl',
  'screenshotUrls',
])

function buildAbsoluteUrl(path) {
  if (!rawBaseURL || rawBaseURL === '{{baseURL}}') return path
  try {
    return new URL(path, rawBaseURL).toString()
  } catch {
    return path
  }
}

function normalizeMediaString(value) {
  if (typeof value !== 'string') return value
  if (!value) return value
  if (value.startsWith('http://') || value.startsWith('https://')) return value

  if (value.startsWith('/media/')) {
    return buildAbsoluteUrl(value)
  }
  if (value.startsWith('media/')) {
    return buildAbsoluteUrl(`/${value}`)
  }

  const mediaIndex = value.indexOf('/media/')
  if (mediaIndex >= 0) {
    return buildAbsoluteUrl(value.slice(mediaIndex))
  }

  return value
}

function shouldNormalizeByKey(parentKey) {
  return URL_FIELD_KEYS.has(parentKey || '')
}

export function normalizeMediaUrls(data, parentKey = '') {
  if (Array.isArray(data)) {
    return data.map((item) => normalizeMediaUrls(item, parentKey))
  }
  if (data && typeof data === 'object') {
    const output = {}
    Object.entries(data).forEach(([key, value]) => {
      output[key] = normalizeMediaUrls(value, key)
    })
    return output
  }
  if (typeof data === 'string' && shouldNormalizeByKey(parentKey)) {
    return normalizeMediaString(data)
  }
  return data
}
