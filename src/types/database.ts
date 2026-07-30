export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          daily_calorie_goal: number
          protein_goal: number
          carbs_goal: number
          fat_goal: number
          streak: number
          created_at: string
          height_cm: number | null
          weight_kg: number | null
          age: number | null
          gender: 'male' | 'female' | null
          activity_level: 'sedentary' | 'light' | 'moderate' | 'heavy' | null
          fitness_goal: 'lose' | 'maintain' | 'gain' | null
          is_onboarded: boolean
        }
        Insert: {
          id: string
          daily_calorie_goal?: number
          protein_goal?: number
          carbs_goal?: number
          fat_goal?: number
          streak?: number
          created_at?: string
          height_cm?: number | null
          weight_kg?: number | null
          age?: number | null
          gender?: 'male' | 'female' | null
          activity_level?: 'sedentary' | 'light' | 'moderate' | 'heavy' | null
          fitness_goal?: 'lose' | 'maintain' | 'gain' | null
          is_onboarded?: boolean
        }
        Update: {
          id?: string
          daily_calorie_goal?: number
          protein_goal?: number
          carbs_goal?: number
          fat_goal?: number
          streak?: number
          created_at?: string
          height_cm?: number | null
          weight_kg?: number | null
          age?: number | null
          gender?: 'male' | 'female' | null
          activity_level?: 'sedentary' | 'light' | 'moderate' | 'heavy' | null
          fitness_goal?: 'lose' | 'maintain' | 'gain' | null
          is_onboarded?: boolean
        }
        Relationships: []
      }
      meals: {
        Row: {
          id: string
          user_id: string
          name: string
          image_url: string | null
          calories: number
          protein: number
          carbs: number
          fat: number
          health_score: number | null
          meal_type: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack' | null
          logged_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          image_url?: string | null
          calories?: number
          protein?: number
          carbs?: number
          fat?: number
          health_score?: number | null
          meal_type?: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack' | null
          logged_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          image_url?: string | null
          calories?: number
          protein?: number
          carbs?: number
          fat?: number
          health_score?: number | null
          meal_type?: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack' | null
          logged_at?: string
          created_at?: string
        }
        Relationships: []
      }
      meal_items: {
        Row: {
          id: string
          meal_id: string
          item_name: string
          calories: number
          portion_size: number
          created_at: string
        }
        Insert: {
          id?: string
          meal_id: string
          item_name: string
          calories?: number
          portion_size?: number
          created_at?: string
        }
        Update: {
          id?: string
          meal_id?: string
          item_name?: string
          calories?: number
          portion_size?: number
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
