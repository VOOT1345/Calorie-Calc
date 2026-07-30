import type { Profile } from '@/types'

const DEMO_STORAGE_KEY = 'nutriai-demo-profile'
const PROFILE_CACHE_PREFIX = 'nutriai-profile-cache'

export function getDemoProfile(userId: string): Profile | null {
  try {
    const raw = localStorage.getItem(`${DEMO_STORAGE_KEY}-${userId}`)
    return raw ? (JSON.parse(raw) as Profile) : null
  } catch {
    return null
  }
}

export function saveDemoProfile(userId: string, profile: Profile) {
  localStorage.setItem(`${DEMO_STORAGE_KEY}-${userId}`, JSON.stringify(profile))
}

/** Short-lived cache so the dashboard has targets while onboarding saves to Supabase. */
export function cacheProfile(userId: string, profile: Profile) {
  sessionStorage.setItem(`${PROFILE_CACHE_PREFIX}-${userId}`, JSON.stringify(profile))
}

export function getCachedProfile(userId: string): Profile | null {
  try {
    const raw = sessionStorage.getItem(`${PROFILE_CACHE_PREFIX}-${userId}`)
    return raw ? (JSON.parse(raw) as Profile) : null
  } catch {
    return null
  }
}

export function clearCachedProfile(userId: string) {
  sessionStorage.removeItem(`${PROFILE_CACHE_PREFIX}-${userId}`)
}
