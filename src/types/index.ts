export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack'
export type Gender = 'male' | 'female'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'heavy'
export type FitnessGoal = 'lose' | 'maintain' | 'gain'

export interface Profile {
  id: string
  daily_calorie_goal: number
  protein_goal: number
  carbs_goal: number
  fat_goal: number
  streak: number
  created_at: string
  height_cm?: number | null
  weight_kg?: number | null
  age?: number | null
  gender?: Gender | null
  activity_level?: ActivityLevel | null
  fitness_goal?: FitnessGoal | null
  is_onboarded: boolean
}

export interface OnboardingFormData {
  gender: Gender
  age: number
  heightCm: number
  weightKg: number
  activityLevel: ActivityLevel
  fitnessGoal: FitnessGoal
}

export interface MealItem {
  id: string
  meal_id: string
  item_name: string
  calories: number
  portion_size: number
}

export interface Meal {
  id: string
  user_id: string
  name: string
  image_url: string | null
  calories: number
  protein: number
  carbs: number
  fat: number
  health_score: number | null
  meal_type: MealType | null
  logged_at: string
  meal_items?: MealItem[]
}

export interface DetectedItem {
  name: string
  calories: number
}

export interface FoodAnalysis {
  mealName: string
  healthScore: number
  totalCalories: number
  totalProteinGrams: number
  totalCarbsGrams: number
  totalFatGrams: number
  detectedItems: DetectedItem[]
}

export interface DailyTotals {
  calories: number
  protein: number
  carbs: number
  fat: number
}

export type DateTab = 'today' | 'yesterday' | 'custom'
