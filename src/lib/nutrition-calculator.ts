export type Gender = 'male' | 'female'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'heavy'
export type FitnessGoal = 'lose' | 'maintain' | 'gain'

export interface OnboardingInput {
  gender: Gender
  age: number
  heightCm: number
  weightKg: number
  activityLevel: ActivityLevel
  fitnessGoal: FitnessGoal
}

export interface NutritionTargets {
  dailyCalories: number
  proteinGrams: number
  carbsGrams: number
  fatGrams: number
  bmr: number
  tdee: number
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  heavy: 1.725,
}

export function lbsToKg(lbs: number): number {
  return lbs * 0.453592
}

export function kgToLbs(kg: number): number {
  return kg / 0.453592
}

export function ftInToCm(feet: number, inches: number): number {
  return feet * 30.48 + inches * 2.54
}

export function cmToFtIn(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54
  const feet = Math.floor(totalInches / 12)
  const inches = Math.round(totalInches % 12)
  return { feet, inches }
}

/** Mifflin-St Jeor BMR */
export function calculateBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: Gender
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return gender === 'male' ? base + 5 : base - 161
}

export function calculateTDEE(bmr: number, activity: ActivityLevel): number {
  return bmr * ACTIVITY_MULTIPLIERS[activity]
}

export function calculateTargetCalories(tdee: number, goal: FitnessGoal): number {
  switch (goal) {
    case 'lose':
      return Math.round(tdee - 500)
    case 'maintain':
      return Math.round(tdee)
    case 'gain':
      return Math.round(tdee + 400)
  }
}

export function calculateMacros(calories: number) {
  return {
    proteinGrams: Math.round((calories * 0.3) / 4),
    carbsGrams: Math.round((calories * 0.4) / 4),
    fatGrams: Math.round((calories * 0.3) / 9),
  }
}

export function calculateNutritionTargets(input: OnboardingInput): NutritionTargets {
  const bmr = calculateBMR(input.weightKg, input.heightCm, input.age, input.gender)
  const tdee = calculateTDEE(bmr, input.activityLevel)
  const dailyCalories = calculateTargetCalories(tdee, input.fitnessGoal)
  const macros = calculateMacros(dailyCalories)

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    dailyCalories,
    ...macros,
  }
}

export const ACTIVITY_OPTIONS: Array<{ id: ActivityLevel; label: string; description: string }> = [
  { id: 'sedentary', label: 'Sedentary', description: 'Little to no exercise' },
  { id: 'light', label: 'Lightly active', description: '1–3 days per week' },
  { id: 'moderate', label: 'Moderately active', description: '3–5 days per week' },
  { id: 'heavy', label: 'Very active', description: '6–7 days per week' },
]

export const GOAL_OPTIONS: Array<{ id: FitnessGoal; label: string; description: string }> = [
  { id: 'lose', label: 'Lose weight', description: '500 kcal deficit per day' },
  { id: 'maintain', label: 'Maintain weight', description: 'Stay at maintenance calories' },
  { id: 'gain', label: 'Gain muscle / weight', description: '400 kcal surplus per day' },
]
