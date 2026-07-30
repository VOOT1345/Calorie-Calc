import { useEffect, useMemo, useState } from 'react'
import { Beef, Cookie, Droplets, Heart, Minus, Plus, Sparkles, Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import type { FoodAnalysis } from '@/types'
import { formatCalories } from '@/lib/utils'
import { formatMealName, isFoodDetected } from '@/lib/gemini-core'

interface AnalysisResultProps {
  analysis: FoodAnalysis
  previewUrl: string | null
  onFix: (prompt: string) => Promise<void>
  onSave: (scaled: FoodAnalysis, servings: number) => Promise<void>
  onRetry: () => void
  fixing?: boolean
  saving?: boolean
}

export function AnalysisResult({
  analysis,
  previewUrl,
  onFix,
  onSave,
  onRetry,
  fixing,
  saving,
}: AnalysisResultProps) {
  const [servings, setServings] = useState(1)
  const [showFix, setShowFix] = useState(false)
  const [fixText, setFixText] = useState('')

  useEffect(() => {
    setServings(1)
  }, [analysis])

  const scaled = useMemo(
    (): FoodAnalysis => ({
      ...analysis,
      totalCalories: Math.round(analysis.totalCalories * servings),
      totalProteinGrams: Math.round(analysis.totalProteinGrams * servings),
      totalCarbsGrams: Math.round(analysis.totalCarbsGrams * servings),
      totalFatGrams: Math.round(analysis.totalFatGrams * servings),
      detectedItems: analysis.detectedItems.map((item) => ({
        ...item,
        calories: Math.round(item.calories * servings),
      })),
    }),
    [analysis, servings]
  )

  const tagPositions = [
    { top: '18%', left: '8%' },
    { top: '42%', right: '6%' },
    { top: '68%', left: '12%' },
    { top: '28%', right: '18%' },
    { top: '55%', left: '40%' },
  ]

  const displayName = formatMealName(scaled.mealName, scaled.detectedItems)
  const foodDetected = isFoodDetected(analysis)

  return (
    <div className="flex max-h-[85vh] flex-col overflow-hidden lg:flex-row">
      <div className="relative h-56 shrink-0 overflow-hidden bg-bg-soft lg:h-auto lg:w-[45%] lg:min-h-[28rem]">
        {previewUrl ? (
          <img src={previewUrl} alt={displayName} className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-bg-soft to-bg">
            <Sparkles className="h-10 w-10 text-accent/40" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-bg-elevated/80 via-transparent to-black/10" />

        {scaled.detectedItems.slice(0, 5).map((item, i) => (
          <motion.div
            key={`${item.name}-${i}`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 + i * 0.08 }}
            whileHover={{ scale: 1.05 }}
            className="absolute cursor-default rounded-full border border-white/25 bg-black/70 px-3 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-colors hover:border-accent/50 hover:bg-black/80"
            style={tagPositions[i]}
          >
            {item.name}: {formatCalories(item.calories)} kcal
          </motion.div>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-6 pt-5 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">{displayName}</h2>
          <p className="text-xs text-ink-faint mt-1">
            {foodDetected
              ? 'AI-detected nutrition · adjust servings if needed'
              : 'Nothing to log yet · try a clearer photo or describe your meal below'}
          </p>
        </div>

        {!foodDetected && (
          <div className="rounded-xl border border-border-subtle bg-bg-soft px-4 py-3 text-sm text-ink-muted">
            No food was detected in this scan. Use <span className="font-medium text-ink">Fix Results</span> to
            describe what you ate, or scan again with a clearer photo of your meal.
          </div>
        )}

        {/* Macro breakdown */}
        <div className="grid grid-cols-2 gap-2.5">
          <StatTile
            label="Calories"
            value={formatCalories(scaled.totalCalories)}
            unit="kcal"
            className="col-span-2 bg-accent-soft border-accent/20"
            valueClass="text-accent"
          />
          <StatTile
            label="Carbs"
            value={`${scaled.totalCarbsGrams}`}
            unit="g"
            icon={<Cookie className="h-3.5 w-3.5 text-carbs" />}
          />
          <StatTile
            label="Protein"
            value={`${scaled.totalProteinGrams}`}
            unit="g"
            icon={<Beef className="h-3.5 w-3.5 text-protein" />}
          />
          <StatTile
            label="Fats"
            value={`${scaled.totalFatGrams}`}
            unit="g"
            icon={<Droplets className="h-3.5 w-3.5 text-fat" />}
          />
          <StatTile
            label="Health Score"
            value={`${scaled.healthScore}`}
            unit="/10"
            icon={<Heart className="h-3.5 w-3.5 text-danger fill-danger/30" />}
          />
        </div>

        {/* Serving adjuster */}
        {foodDetected && (
        <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg p-4 transition-colors hover:border-border">
          <span className="text-sm font-medium text-ink-muted">Servings</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setServings((s) => Math.max(0.5, Math.round((s - 0.5) * 10) / 10))}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-bg-soft text-ink transition-all hover:border-accent/30 hover:bg-accent-soft hover:text-accent"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center font-display text-lg font-bold tabular-nums">{servings}</span>
            <button
              type="button"
              onClick={() => setServings((s) => Math.min(10, Math.round((s + 0.5) * 10) / 10))}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-bg-soft text-ink transition-all hover:border-accent/30 hover:bg-accent-soft hover:text-accent"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
        )}

        {showFix && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="space-y-2"
          >
            <textarea
              value={fixText}
              onChange={(e) => setFixText(e.target.value)}
              placeholder="e.g. Remove the beer, or that's oatmeal not pancakes"
              rows={3}
              className="w-full resize-none rounded-2xl border border-border bg-bg px-4 py-3 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
            <Button
              variant="secondary"
              className="w-full"
              disabled={!fixText.trim() || fixing}
              onClick={async () => {
                await onFix(fixText.trim())
                setShowFix(false)
                setFixText('')
              }}
            >
              {fixing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Apply correction
            </Button>
          </motion.div>
        )}

        <div className="flex gap-2.5 pt-1">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => setShowFix((v) => !v)}
            disabled={fixing || saving}
          >
            Fix Results
          </Button>
          {foodDetected ? (
            <Button
              className="flex-[1.4]"
              disabled={saving || fixing}
              onClick={() => void onSave(scaled, servings)}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Done / Save Meal
            </Button>
          ) : (
            <Button className="flex-[1.4]" disabled={fixing || saving} onClick={onRetry}>
              Scan again
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function StatTile({
  label,
  value,
  unit,
  icon,
  className = '',
  valueClass = 'text-ink',
}: {
  label: string
  value: string
  unit: string
  icon?: React.ReactNode
  className?: string
  valueClass?: string
}) {
  return (
    <div className={`rounded-xl border border-border-subtle bg-bg p-4 transition-all duration-200 hover:border-border hover:shadow-md hover:shadow-black/20 ${className}`}>
      <div className="flex items-center gap-1.5 text-[11px] text-ink-faint">
        {icon}
        {label}
      </div>
      <p className={`mt-1 font-display text-xl font-bold tabular-nums ${valueClass}`}>
        {value}
        <span className="ml-1 text-xs font-medium text-ink-faint">{unit}</span>
      </p>
    </div>
  )
}
