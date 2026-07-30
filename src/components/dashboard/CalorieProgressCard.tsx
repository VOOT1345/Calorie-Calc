import { motion } from 'framer-motion'
import { CalendarOff } from 'lucide-react'
import { ProgressRing } from '@/components/ui/progress-ring'
import { formatCalories } from '@/lib/utils'
import { APP_NAME } from '@/lib/brand'
import type { DailyTotals, Profile } from '@/types'

interface CalorieProgressCardProps {
  profile: Profile
  totals: DailyTotals
  inactiveDay?: boolean
  inactiveMessage?: string
}

function MacroGauge({
  label,
  left,
  goal,
  color,
  delay,
}: {
  label: string
  left: number
  goal: number
  color: string
  delay: number
}) {
  const consumed = Math.max(0, goal - left)
  const progress = goal > 0 ? Math.min(1, consumed / goal) : 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="group flex flex-col items-center gap-3 rounded-xl border border-border-subtle bg-bg/60 p-4 transition-all duration-300 hover:border-border hover:bg-bg hover:shadow-lg hover:shadow-black/20"
    >
      <ProgressRing
        progress={progress}
        size={72}
        strokeWidth={6}
        color={color}
        trackColor="var(--color-bg-soft)"
      >
        <span className="text-xs font-bold tabular-nums text-ink">
          {Math.max(0, Math.round(left))}
        </span>
      </ProgressRing>
      <div className="text-center">
        <p className="text-sm font-semibold text-ink transition-colors group-hover:text-ink">{label}</p>
        <p className="text-xs text-ink-faint tabular-nums">
          {Math.round(consumed)}g eaten · {goal}g goal
        </p>
      </div>
    </motion.div>
  )
}

export function CalorieProgressCard({
  profile,
  totals,
  inactiveDay,
  inactiveMessage,
}: CalorieProgressCardProps) {
  const remaining = Math.max(0, profile.daily_calorie_goal - totals.calories)
  const progress = Math.min(1, totals.calories / profile.daily_calorie_goal)
  const over = totals.calories > profile.daily_calorie_goal

  if (inactiveDay) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="surface-card-static overflow-hidden"
      >
        <div className="flex flex-col items-center justify-center px-8 py-24 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-bg-soft">
            <CalendarOff className="h-7 w-7 text-ink-faint" />
          </div>
          <h2 className="font-display text-lg font-semibold text-ink">No data for this day</h2>
          <p className="mt-2 max-w-md text-sm text-ink-faint leading-relaxed">
            {inactiveMessage ??
              `You were not tracking on this day. Select a date from when you joined ${APP_NAME}.`}
          </p>
        </div>
      </motion.section>
    )
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="surface-card-static overflow-hidden"
    >
      <div className="border-b border-border-subtle px-6 py-5">
        <h2 className="font-display text-lg font-semibold text-ink">Daily Overview</h2>
        <p className="mt-0.5 text-sm text-ink-faint">Track calories and macros for today</p>
      </div>

      <div className="grid gap-8 p-6 lg:grid-cols-[auto_1fr] lg:items-center">
        <div className="flex justify-center">
          <div className="group relative">
            <div className="absolute inset-0 rounded-full bg-accent/5 blur-2xl transition-opacity duration-500 group-hover:opacity-100 opacity-60" />
            <ProgressRing
              progress={over ? 1 : progress}
              size={240}
              strokeWidth={16}
              color={over ? 'var(--color-danger)' : 'var(--color-accent)'}
              className="pulse-ring relative"
            >
              <div className="text-center px-6">
                <p className="font-display text-5xl font-bold tracking-tight tabular-nums text-ink leading-none">
                  {formatCalories(over ? totals.calories - profile.daily_calorie_goal : remaining)}
                </p>
                <p className="mt-2 text-base text-ink-muted">
                  {over ? 'calories over goal' : 'calories remaining'}
                </p>
                <p className="mt-1 text-sm text-ink-faint tabular-nums">
                  {formatCalories(totals.calories)} / {formatCalories(profile.daily_calorie_goal)} kcal
                </p>
              </div>
            </ProgressRing>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <MacroGauge
            label="Protein"
            left={Math.max(0, profile.protein_goal - totals.protein)}
            goal={profile.protein_goal}
            color="var(--color-protein)"
            delay={0.1}
          />
          <MacroGauge
            label="Carbs"
            left={Math.max(0, profile.carbs_goal - totals.carbs)}
            goal={profile.carbs_goal}
            color="var(--color-carbs)"
            delay={0.18}
          />
          <MacroGauge
            label="Fats"
            left={Math.max(0, profile.fat_goal - totals.fat)}
            goal={profile.fat_goal}
            color="var(--color-fat)"
            delay={0.26}
          />
        </div>
      </div>
    </motion.section>
  )
}
