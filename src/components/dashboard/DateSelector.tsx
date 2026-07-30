import { useRef } from 'react'
import { format, isToday, isYesterday, subDays } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { isDateSelectable, isYesterdayAccessible } from '@/lib/date-access'
import { cn } from '@/lib/utils'
import type { DateTab } from '@/types'

interface DateSelectorProps {
  tab: DateTab
  selectedDate: Date
  accountStartDate: Date
  onTabChange: (tab: DateTab, date: Date) => void
}

export function DateSelector({
  tab,
  selectedDate,
  accountStartDate,
  onTabChange,
}: DateSelectorProps) {
  const dateInputRef = useRef<HTMLInputElement>(null)
  const yesterdayAccessible = isYesterdayAccessible(accountStartDate)

  const tabs: Array<{ id: DateTab; label: string; date: Date; disabled?: boolean }> = [
    { id: 'today', label: 'Today', date: new Date() },
    { id: 'yesterday', label: 'Yesterday', date: subDays(new Date(), 1), disabled: !yesterdayAccessible },
  ]

  const customLabel =
    tab === 'custom' && !isToday(selectedDate) && !isYesterday(selectedDate)
      ? format(selectedDate, 'MMM d, yyyy')
      : 'Pick date'

  function openDatePicker() {
    const input = dateInputRef.current
    if (!input) return
    input.focus()
    if (typeof input.showPicker === 'function') {
      input.showPicker()
    } else {
      input.click()
    }
  }

  return (
    <nav className="hidden items-center gap-1 md:flex">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          title={
            t.disabled
              ? `Tracking started ${format(accountStartDate, 'MMM d, yyyy')}`
              : undefined
          }
          onClick={() => onTabChange(t.id, t.date)}
          className={cn(
            'rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200',
            tab === t.id
              ? 'bg-bg-soft text-ink shadow-sm'
              : t.disabled
                ? 'text-ink-faint/50 hover:bg-bg-soft/40 hover:text-ink-faint'
                : 'text-ink-faint hover:bg-bg-soft/60 hover:text-accent'
          )}
        >
          {t.label}
        </button>
      ))}

      <div className="relative">
        <button
          type="button"
          onClick={openDatePicker}
          title={`Select a date from ${format(accountStartDate, 'MMM d, yyyy')} to today`}
          className={cn(
            'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200',
            tab === 'custom'
              ? 'bg-bg-soft text-ink shadow-sm'
              : 'text-ink-faint hover:bg-accent-soft hover:text-accent'
          )}
        >
          <CalendarDays className="h-3.5 w-3.5" />
          <span>{customLabel}</span>
        </button>
        <input
          ref={dateInputRef}
          type="date"
          aria-label="Pick a date"
          min={format(accountStartDate, 'yyyy-MM-dd')}
          max={format(new Date(), 'yyyy-MM-dd')}
          value={format(selectedDate, 'yyyy-MM-dd')}
          onChange={(e) => {
            if (!e.target.value) return
            const picked = new Date(`${e.target.value}T12:00:00`)
            if (!isDateSelectable(picked, accountStartDate)) return
            onTabChange('custom', picked)
          }}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
          tabIndex={-1}
        />
      </div>
    </nav>
  )
}
