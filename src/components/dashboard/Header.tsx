import { Flame, LogOut, Plus, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DateSelector } from '@/components/dashboard/DateSelector'
import type { DateTab } from '@/types'

interface HeaderProps {
  streak: number
  isDemo?: boolean
  dateTab: DateTab
  selectedDate: Date
  accountStartDate: Date
  onDateChange: (tab: DateTab, date: Date) => void
  onLogMeal: () => void
  onSettings?: () => void
}

export function Header({
  streak,
  isDemo,
  dateTab,
  selectedDate,
  accountStartDate,
  onDateChange,
  onLogMeal,
  onSettings,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-4 lg:px-8">
        <div className="flex items-center gap-10">
          <a href="/" className="group flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft border border-accent/20 transition-all duration-200 group-hover:border-accent/50 group-hover:shadow-lg group-hover:shadow-accent/10">
              <span className="font-display text-sm font-bold text-accent">C</span>
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-ink transition-colors group-hover:text-accent">
              Calorie<span className="text-accent group-hover:text-accent-dim">Calc</span>
            </span>
          </a>

          <DateSelector
            tab={dateTab}
            selectedDate={selectedDate}
            accountStartDate={accountStartDate}
            onTabChange={onDateChange}
          />
        </div>

        <div className="flex items-center gap-3">
          {isDemo && (
            <span className="hidden rounded-full border border-border bg-bg-soft px-3 py-1 text-xs text-ink-faint sm:inline">
              Demo mode
            </span>
          )}

          <div
            className="flex items-center gap-2 rounded-xl border border-streak/20 bg-streak/10 px-3 py-1.5 transition-all duration-200 hover:border-streak/40 hover:bg-streak/15 hover:shadow-md hover:shadow-streak/10"
            title="Day streak"
          >
            <Flame className="h-4 w-4 text-streak fill-streak" />
            <span className="text-sm font-bold tabular-nums text-streak">{streak}</span>
            <span className="hidden text-xs text-streak/70 sm:inline">day streak</span>
          </div>

          <Button onClick={onLogMeal} className="gap-2">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Log Meal</span>
            <span className="sm:hidden">Log</span>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="rounded-xl border border-transparent hover:border-border"
            onClick={onSettings}
            aria-label="Sign out"
          >
            {isDemo ? (
              <Settings className="h-4 w-4" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </header>
  )
}
