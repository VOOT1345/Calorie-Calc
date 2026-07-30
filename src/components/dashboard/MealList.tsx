import { format } from 'date-fns'
import { Beef, Cookie, CalendarOff, Droplets, Plus, Trash2, Utensils } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { getDayAccessStatus, getEmptyDayMessage } from '@/lib/date-access'
import type { Meal } from '@/types'
import { formatCalories } from '@/lib/utils'

interface MealListProps {
  meals: Meal[]
  selectedDate: Date
  accountStartDate: Date
  onDelete?: (id: string) => void
  onLogMeal?: () => void
}

export function MealList({
  meals,
  selectedDate,
  accountStartDate,
  onDelete,
  onLogMeal,
}: MealListProps) {
  const dayStatus = getDayAccessStatus(selectedDate, accountStartDate, meals.length)
  const emptyMessage = getEmptyDayMessage(selectedDate, accountStartDate)

  return (
    <section>
      <div className="mb-5 flex items-end justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">Recently Logged</h2>
          <p className="mt-1 text-sm text-ink-faint">
            {dayStatus === 'before-account'
              ? 'Not available for this day'
              : `${meals.length} meal${meals.length !== 1 ? 's' : ''} tracked`}
          </p>
        </div>
        {onLogMeal && dayStatus !== 'before-account' && (
          <Button variant="outline" size="sm" onClick={onLogMeal} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            Add meal
          </Button>
        )}
      </div>

      {meals.length === 0 ? (
        <div className="surface-card-static flex flex-col items-center justify-center px-8 py-20 text-center">
          <div
            className={`mb-4 flex h-16 w-16 items-center justify-center rounded-2xl ${
              dayStatus === 'before-account' ? 'bg-bg-soft' : 'bg-bg-soft'
            }`}
          >
            {dayStatus === 'before-account' ? (
              <CalendarOff className="h-7 w-7 text-ink-faint" />
            ) : (
              <Utensils className="h-7 w-7 text-ink-faint" />
            )}
          </div>
          <p className="font-medium text-ink-muted">{emptyMessage.title}</p>
          <p className="mt-1 max-w-sm text-sm text-ink-faint leading-relaxed">
            {emptyMessage.description}
          </p>
          {emptyMessage.showLogAction && onLogMeal && (
            <Button onClick={onLogMeal} className="mt-6 gap-2">
              <Plus className="h-4 w-4" />
              Log your first meal
            </Button>
          )}
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <AnimatePresence initial={false}>
            {meals.map((meal, i) => (
              <motion.li
                key={meal.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ delay: i * 0.05 }}
                className="surface-card group overflow-hidden"
              >
                <div className="flex gap-4 p-4">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-bg-soft">
                    {meal.image_url ? (
                      <img
                        src={meal.image_url}
                        alt={meal.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-ink-faint transition-colors group-hover:text-ink-muted">
                        <Utensils className="h-7 w-7 opacity-50" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink transition-colors group-hover:text-accent">
                          {meal.name}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-faint">
                          {meal.meal_type ? `${meal.meal_type} · ` : ''}
                          {format(new Date(meal.logged_at), 'h:mm a')}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="shrink-0 font-display text-lg font-bold tabular-nums text-accent">
                          {formatCalories(meal.calories)}
                          <span className="ml-0.5 text-xs font-medium text-ink-faint">kcal</span>
                        </span>
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(meal.id)}
                            className="rounded-lg p-2 text-ink-faint opacity-0 transition-all duration-200 hover:bg-danger/10 hover:text-danger group-hover:opacity-100 focus:opacity-100"
                            aria-label="Delete meal"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <MacroChip icon={<Beef className="h-3 w-3" />} value={meal.protein} unit="Protein" color="text-protein" />
                      <MacroChip icon={<Cookie className="h-3 w-3" />} value={meal.carbs} unit="Carbs" color="text-carbs" />
                      <MacroChip icon={<Droplets className="h-3 w-3" />} value={meal.fat} unit="Fat" color="text-fat" />
                    </div>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  )
}

function MacroChip({
  icon,
  value,
  unit,
  color,
}: {
  icon: React.ReactNode
  value: number
  unit: string
  color: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg/80 px-2.5 py-1 text-xs font-medium tabular-nums transition-all duration-200 hover:border-border hover:bg-bg ${color}`}
    >
      {icon}
      {Math.round(value)}g {unit}
    </span>
  )
}
