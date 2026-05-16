import http from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { isMockMode } from '@/api/mockStorage'
import { fallbackRegionOptions } from '@/constants/regions'

export async function getRegionOptionsApi() {
  if (isMockMode()) {
    return fallbackRegionOptions
  }
  const res = await http.get(ENDPOINTS.META_REGIONS)
  return res?.regions || fallbackRegionOptions
}
