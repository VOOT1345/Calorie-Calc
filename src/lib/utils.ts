import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCalories(n: number): string {
  return Math.round(n).toLocaleString()
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function fileToBase64(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      const base64 = result.includes(',') ? result.split(',')[1] : result
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/** Turn low-level fetch/network errors into actionable copy for toasts. */
export function formatApiError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback
  const msg = err.message.toLowerCase()
  if (
    err.name === 'AbortError' ||
    msg.includes('aborted') ||
    msg.includes('timed out') ||
    msg === 'failed to fetch' ||
    msg === 'fetch failed' ||
    msg.includes('network')
  ) {
    return 'Cannot reach Supabase. Check your internet, confirm the project is not paused in the Supabase dashboard, then retry.'
  }
  return err.message || fallback
}

export function guessMealType(date = new Date()): 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack' {
  const hour = date.getHours()
  if (hour < 11) return 'Breakfast'
  if (hour < 15) return 'Lunch'
  if (hour < 20) return 'Dinner'
  return 'Snack'
}
