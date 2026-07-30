import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  Flame,
  Loader2,
  Target,
  User,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  ACTIVITY_OPTIONS,
  GOAL_OPTIONS,
  calculateNutritionTargets,
  cmToFtIn,
  ftInToCm,
  kgToLbs,
  lbsToKg,
} from '@/lib/nutrition-calculator'
import { APP_NAME } from '@/lib/brand'
import { cn, formatApiError } from '@/lib/utils'
import type { ActivityLevel, FitnessGoal, Gender, OnboardingFormData } from '@/types'

interface OnboardingWizardProps {
  onComplete: (data: OnboardingFormData) => Promise<unknown>
}

type Step = 1 | 2 | 3
type HeightUnit = 'cm' | 'ft'
type WeightUnit = 'kg' | 'lbs'

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 48 : -48, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -48 : 48, opacity: 0 }),
}

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState<Step>(1)
  const [direction, setDirection] = useState(1)
  const [saving, setSaving] = useState(false)

  const [gender, setGender] = useState<Gender | null>(null)
  const [age, setAge] = useState('')
  const [heightUnit, setHeightUnit] = useState<HeightUnit>('cm')
  const [heightCm, setHeightCm] = useState('')
  const [heightFt, setHeightFt] = useState('')
  const [heightIn, setHeightIn] = useState('')
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg')
  const [weight, setWeight] = useState('')
  const [activityLevel, setActivityLevel] = useState<ActivityLevel | null>(null)
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal | null>(null)

  const resolvedHeightCm = useMemo(() => {
    if (heightUnit === 'cm') return parseFloat(heightCm) || 0
    return ftInToCm(parseInt(heightFt) || 0, parseInt(heightIn) || 0)
  }, [heightUnit, heightCm, heightFt, heightIn])

  const resolvedWeightKg = useMemo(() => {
    const w = parseFloat(weight) || 0
    return weightUnit === 'kg' ? w : lbsToKg(w)
  }, [weight, weightUnit])

  const previewTargets = useMemo(() => {
    if (!gender || !activityLevel || !fitnessGoal) return null
    const ageNum = parseInt(age)
    if (!ageNum || !resolvedHeightCm || !resolvedWeightKg) return null
    return calculateNutritionTargets({
      gender,
      age: ageNum,
      heightCm: resolvedHeightCm,
      weightKg: resolvedWeightKg,
      activityLevel,
      fitnessGoal,
    })
  }, [gender, age, resolvedHeightCm, resolvedWeightKg, activityLevel, fitnessGoal])

  const step1Valid =
    gender !== null &&
    parseInt(age) >= 13 &&
    parseInt(age) <= 120 &&
    resolvedHeightCm >= 100 &&
    resolvedHeightCm <= 250 &&
    resolvedWeightKg >= 30 &&
    resolvedWeightKg <= 300

  const step2Valid = activityLevel !== null
  const step3Valid = fitnessGoal !== null && previewTargets !== null

  function goTo(next: Step) {
    setDirection(next > step ? 1 : -1)
    setStep(next)
  }

  async function handleFinish() {
    if (!gender || !activityLevel || !fitnessGoal || !previewTargets) return
    setSaving(true)
    try {
      await onComplete({
        gender,
        age: parseInt(age),
        heightCm: resolvedHeightCm,
        weightKg: resolvedWeightKg,
        activityLevel,
        fitnessGoal,
      })
      toast.success('Your personalized plan is ready!')
    } catch (err) {
      toast.error(formatApiError(err, 'Failed to save profile'))
    } finally {
      setSaving(false)
    }
  }

  const steps = [
    { num: 1, label: 'Biometrics', icon: User },
    { num: 2, label: 'Activity', icon: Activity },
    { num: 3, label: 'Goal', icon: Target },
  ]

  return (
    <div className="app-shell flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-2xl">
        {/* Progress header */}
        <div className="mb-10">
          <p className="text-sm font-medium text-accent">Welcome to {APP_NAME}</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-ink">Let's personalize your plan</h1>
          <p className="mt-2 text-sm text-ink-muted">
            We'll calculate your daily calorie and macro targets using the Mifflin-St Jeor equation.
          </p>

          <div className="mt-8 flex items-center gap-2">
            {steps.map((s, i) => (
              <div key={s.num} className="flex flex-1 items-center gap-2">
                <div
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-bold transition-all duration-300',
                    step >= s.num
                      ? 'border-accent/40 bg-accent-soft text-accent shadow-sm shadow-accent/10'
                      : 'border-border bg-bg-soft text-ink-faint hover:border-accent/30 hover:text-accent'
                  )}
                >
                  {step > s.num ? <Check className="h-4 w-4" /> : s.num}
                </div>
                <span
                  className={cn(
                    'hidden text-sm font-medium sm:inline transition-colors',
                    step >= s.num ? 'text-ink' : 'text-ink-faint'
                  )}
                >
                  {s.label}
                </span>
                {i < steps.length - 1 && (
                  <div
                    className={cn(
                      'mx-1 h-px flex-1 transition-colors duration-300',
                      step > s.num ? 'bg-accent/40' : 'bg-border'
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step content */}
        <div className="surface-card-static overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            {step === 1 && (
              <motion.div
                key="step1"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="p-6 sm:p-8 space-y-6"
              >
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">Basic biometrics</h2>
                  <p className="mt-1 text-sm text-ink-faint">Tell us about yourself to calculate your BMR.</p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-ink-muted">Gender</label>
                  <div className="grid grid-cols-2 gap-3">
                    {(['male', 'female'] as Gender[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={cn(
                          'rounded-xl border px-4 py-3 text-sm font-semibold capitalize transition-all duration-200 hover:-translate-y-0.5',
                          gender === g
                            ? 'border-accent/40 bg-accent-soft text-accent shadow-sm shadow-accent/10'
                            : 'border-border bg-bg-soft text-ink-muted hover:border-accent/40 hover:bg-accent-soft hover:text-accent hover:shadow-sm hover:shadow-accent/10'
                        )}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="age" className="mb-2 block text-sm font-medium text-ink-muted">
                    Age (years)
                  </label>
                  <input
                    id="age"
                    type="number"
                    min={13}
                    max={120}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="25"
                    className="input-field"
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-sm font-medium text-ink-muted">Height</label>
                    <UnitToggle
                      options={[
                        { id: 'cm', label: 'cm' },
                        { id: 'ft', label: 'ft/in' },
                      ]}
                      value={heightUnit}
                      onChange={(v) => {
                        setHeightUnit(v as HeightUnit)
                        if (v === 'ft' && heightCm) {
                          const { feet, inches } = cmToFtIn(parseFloat(heightCm))
                          setHeightFt(String(feet))
                          setHeightIn(String(inches))
                        }
                        if (v === 'cm' && (heightFt || heightIn)) {
                          setHeightCm(String(Math.round(ftInToCm(parseInt(heightFt) || 0, parseInt(heightIn) || 0))))
                        }
                      }}
                    />
                  </div>
                  {heightUnit === 'cm' ? (
                    <input
                      type="number"
                      min={100}
                      max={250}
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      placeholder="175"
                      className="input-field"
                    />
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="number"
                        min={3}
                        max={8}
                        value={heightFt}
                        onChange={(e) => setHeightFt(e.target.value)}
                        placeholder="Ft"
                        className="input-field"
                      />
                      <input
                        type="number"
                        min={0}
                        max={11}
                        value={heightIn}
                        onChange={(e) => setHeightIn(e.target.value)}
                        placeholder="In"
                        className="input-field"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-sm font-medium text-ink-muted">Current weight</label>
                    <UnitToggle
                      options={[
                        { id: 'kg', label: 'kg' },
                        { id: 'lbs', label: 'lbs' },
                      ]}
                      value={weightUnit}
                      onChange={(v) => {
                        const w = parseFloat(weight) || 0
                        if (v === 'lbs' && weightUnit === 'kg') setWeight(String(Math.round(kgToLbs(w))))
                        if (v === 'kg' && weightUnit === 'lbs') setWeight(String(Math.round(lbsToKg(w) * 10) / 10))
                        setWeightUnit(v as WeightUnit)
                      }}
                    />
                  </div>
                  <input
                    type="number"
                    min={weightUnit === 'kg' ? 30 : 66}
                    max={weightUnit === 'kg' ? 300 : 660}
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder={weightUnit === 'kg' ? '70' : '154'}
                    className="input-field"
                  />
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="p-6 sm:p-8 space-y-6"
              >
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">Activity level</h2>
                  <p className="mt-1 text-sm text-ink-faint">How active are you on a typical week?</p>
                </div>

                <div className="space-y-3">
                  {ACTIVITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActivityLevel(opt.id)}
                      className={cn(
                        'group w-full rounded-xl border px-4 py-4 text-left transition-all duration-200 hover:-translate-y-0.5',
                        activityLevel === opt.id
                          ? 'border-accent/40 bg-accent-soft shadow-sm shadow-accent/10'
                          : 'border-border bg-bg-soft hover:border-accent/40 hover:bg-accent-soft hover:shadow-sm hover:shadow-accent/10'
                      )}
                    >
                      <p
                        className={cn(
                          'font-semibold transition-colors duration-200',
                          activityLevel === opt.id ? 'text-accent' : 'text-ink group-hover:text-accent'
                        )}
                      >
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-sm text-ink-faint">{opt.description}</p>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="p-6 sm:p-8 space-y-6"
              >
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">Primary fitness goal</h2>
                  <p className="mt-1 text-sm text-ink-faint">We'll adjust your calorie target accordingly.</p>
                </div>

                <div className="space-y-3">
                  {GOAL_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFitnessGoal(opt.id)}
                      className={cn(
                        'group w-full rounded-xl border px-4 py-4 text-left transition-all duration-200 hover:-translate-y-0.5',
                        fitnessGoal === opt.id
                          ? 'border-accent/40 bg-accent-soft shadow-sm shadow-accent/10'
                          : 'border-border bg-bg-soft hover:border-accent/40 hover:bg-accent-soft hover:shadow-sm hover:shadow-accent/10'
                      )}
                    >
                      <p
                        className={cn(
                          'font-semibold transition-colors duration-200',
                          fitnessGoal === opt.id ? 'text-accent' : 'text-ink group-hover:text-accent'
                        )}
                      >
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-sm text-ink-faint">{opt.description}</p>
                    </button>
                  ))}
                </div>

                {previewTargets && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-accent/20 bg-accent-soft/50 p-5"
                  >
                    <div className="flex items-center gap-2 mb-4">
                      <Flame className="h-4 w-4 text-accent" />
                      <p className="font-display font-semibold text-ink">Your personalized targets</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <TargetStat label="Calories" value={String(previewTargets.dailyCalories)} unit="kcal" />
                      <TargetStat label="Protein" value={String(previewTargets.proteinGrams)} unit="g" />
                      <TargetStat label="Carbs" value={String(previewTargets.carbsGrams)} unit="g" />
                      <TargetStat label="Fats" value={String(previewTargets.fatGrams)} unit="g" />
                    </div>
                    <p className="mt-3 text-xs text-ink-faint">
                      BMR {previewTargets.bmr} kcal · TDEE {previewTargets.tdee} kcal
                    </p>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between border-t border-border-subtle px-6 py-4 sm:px-8">
            <Button
              variant="ghost"
              onClick={() => goTo((step - 1) as Step)}
              disabled={step === 1}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {step < 3 ? (
              <Button
                onClick={() => goTo((step + 1) as Step)}
                disabled={step === 1 ? !step1Valid : !step2Valid}
                className="gap-1.5"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={() => void handleFinish()} disabled={!step3Valid || saving} className="gap-1.5">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Finish setup
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function UnitToggle({
  options,
  value,
  onChange,
}: {
  options: Array<{ id: string; label: string }>
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="flex rounded-lg border border-border bg-bg-soft p-0.5 transition-colors duration-200 hover:border-accent/30">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-200',
            value === opt.id
              ? 'bg-accent-soft text-accent shadow-sm shadow-accent/10'
              : 'text-ink-faint hover:bg-accent-soft hover:text-accent'
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

function TargetStat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="rounded-lg bg-bg/60 px-3 py-2 text-center">
      <p className="text-[10px] uppercase tracking-wide text-ink-faint">{label}</p>
      <p className="font-display text-lg font-bold tabular-nums text-accent">
        {value}
        <span className="ml-0.5 text-xs font-medium text-ink-faint">{unit}</span>
      </p>
    </div>
  )
}
