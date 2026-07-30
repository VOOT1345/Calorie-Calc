import { useCallback, useEffect, useState } from 'react'
import type { OnboardingFormData, Profile } from '@/types'
import { calculateNutritionTargets } from '@/lib/nutrition-calculator'
import { getDemoProfile, saveDemoProfile, cacheProfile, clearCachedProfile } from '@/lib/demo-profile'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

export function useProfile(userId: string | undefined, isDemo: boolean) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    if (isDemo || !isSupabaseConfigured || !supabase) {
      const stored = getDemoProfile(userId)
      setProfile(
        stored ?? {
          id: userId,
          daily_calorie_goal: 0,
          protein_goal: 0,
          carbs_goal: 0,
          fat_goal: 0,
          streak: 0,
          created_at: new Date().toISOString(),
          is_onboarded: false,
        }
      )
      setLoading(false)
      return
    }

    setLoading(true)
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()

    if (error && error.code !== 'PGRST116') {
      console.error('Profile load error:', error)
    }

    if (data) {
      setProfile(data as Profile)
    } else {
      setProfile({
        id: userId,
        daily_calorie_goal: 0,
        protein_goal: 0,
        carbs_goal: 0,
        fat_goal: 0,
        streak: 0,
        created_at: new Date().toISOString(),
        is_onboarded: false,
      })
    }
    setLoading(false)
  }, [userId, isDemo])

  useEffect(() => {
    void load()
  }, [load])

  const completeOnboarding = useCallback(
    async (data: OnboardingFormData) => {
      if (!userId) throw new Error('Not authenticated')

      const targets = calculateNutritionTargets({
        gender: data.gender,
        age: data.age,
        heightCm: data.heightCm,
        weightKg: data.weightKg,
        activityLevel: data.activityLevel,
        fitnessGoal: data.fitnessGoal,
      })

      const previousProfile = profile
      const updated: Profile = {
        id: userId,
        daily_calorie_goal: targets.dailyCalories,
        protein_goal: targets.proteinGrams,
        carbs_goal: targets.carbsGrams,
        fat_goal: targets.fatGrams,
        streak: profile?.streak ?? 0,
        created_at: profile?.created_at ?? new Date().toISOString(),
        height_cm: data.heightCm,
        weight_kg: data.weightKg,
        age: data.age,
        gender: data.gender,
        activity_level: data.activityLevel,
        fitness_goal: data.fitnessGoal,
        is_onboarded: true,
      }

      if (isDemo || !supabase) {
        saveDemoProfile(userId, updated)
        setProfile(updated)
        return updated
      }

      // Advance the UI immediately so Finish setup doesn't spin forever on slow networks.
      setProfile(updated)
      cacheProfile(userId, updated)

      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (!sessionData.session) throw new Error('Your session expired. Sign in again and retry.')

      const payload = {
        id: userId,
        daily_calorie_goal: updated.daily_calorie_goal,
        protein_goal: updated.protein_goal,
        carbs_goal: updated.carbs_goal,
        fat_goal: updated.fat_goal,
        height_cm: updated.height_cm,
        weight_kg: updated.weight_kg,
        age: updated.age,
        gender: updated.gender,
        activity_level: updated.activity_level,
        fitness_goal: updated.fitness_goal,
        is_onboarded: true as const,
      }

      try {
        const { data: saved, error } = await supabase
          .from('profiles')
          .upsert(payload, { onConflict: 'id' })
          .select()
          .single()

        if (error) throw error
        const result = saved as Profile
        setProfile(result)
        clearCachedProfile(userId)
        return result
      } catch (err) {
        clearCachedProfile(userId)
        setProfile(
          previousProfile ?? {
            id: userId,
            daily_calorie_goal: 0,
            protein_goal: 0,
            carbs_goal: 0,
            fat_goal: 0,
            streak: 0,
            created_at: new Date().toISOString(),
            is_onboarded: false,
          }
        )
        throw err
      }
    },
    [userId, isDemo, profile]
  )

  return {
    profile,
    loading,
    isOnboarded: profile?.is_onboarded === true,
    completeOnboarding,
    refresh: load,
  }
}
