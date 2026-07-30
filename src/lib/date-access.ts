import {
  format,
  isAfter,
  isBefore,
  isToday,
  isYesterday,
  startOfDay,
  subDays,
} from 'date-fns'
import { APP_NAME } from '@/lib/brand'

export type DayAccessStatus = 'active' | 'before-account' | 'no-meals'

export function getAccountStartDate(createdAt: string): Date {
  return startOfDay(new Date(createdAt))
}

export function isBeforeAccount(date: Date, accountStart: Date): boolean {
  return isBefore(startOfDay(date), accountStart)
}

export function isDateSelectable(date: Date, accountStart: Date): boolean {
  const d = startOfDay(date)
  const today = startOfDay(new Date())
  return !isBefore(d, accountStart) && !isAfter(d, today)
}

export function clampToSelectableRange(date: Date, accountStart: Date): Date {
  const d = startOfDay(date)
  const today = startOfDay(new Date())
  if (isBefore(d, accountStart)) return accountStart
  if (isAfter(d, today)) return today
  return d
}

export function getDayAccessStatus(
  date: Date,
  accountStart: Date,
  mealCount: number
): DayAccessStatus {
  if (isBeforeAccount(date, accountStart)) return 'before-account'
  if (mealCount === 0) return 'no-meals'
  return 'active'
}

export function getEmptyDayMessage(
  date: Date,
  accountStart: Date
): { title: string; description: string; showLogAction: boolean } {
  if (isBeforeAccount(date, accountStart)) {
    return {
      title: 'No tracking on this day',
      description: `You joined ${APP_NAME} on ${format(accountStart, 'MMMM d, yyyy')}. Meals can only be viewed from that day onward.`,
      showLogAction: false,
    }
  }

  if (isToday(date)) {
    return {
      title: 'No meals logged yet today',
      description: 'Upload a photo or describe your food — AI will estimate calories and macros.',
      showLogAction: true,
    }
  }

  if (isYesterday(date)) {
    return {
      title: 'No meals logged yesterday',
      description: "You didn't log any meals yesterday. Select another day or start tracking today.",
      showLogAction: false,
    }
  }

  return {
    title: 'No meals logged',
    description: `Nothing was logged on ${format(date, 'MMMM d, yyyy')}.`,
    showLogAction: false,
  }
}

export function isYesterdayAccessible(accountStart: Date): boolean {
  return !isBeforeAccount(subDays(new Date(), 1), accountStart)
}
