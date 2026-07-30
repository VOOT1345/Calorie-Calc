import { useCallback, useEffect, useMemo, useState } from 'react'
import { endOfDay, startOfDay } from 'date-fns'
import type { DailyTotals, Meal, MealItem, MealType, Profile } from '@/types'
import { getDemoProfile, getCachedProfile, clearCachedProfile } from '@/lib/demo-profile'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

const FALLBACK_PROFILE: Profile = {
  id: 'demo-user',
  daily_calorie_goal: 2000,
  protein_goal: 150,
  carbs_goal: 200,
  fat_goal: 67,
  streak: 0,
  created_at: new Date().toISOString(),
  is_onboarded: false,
}

const DEMO_MEALS: Meal[] = [
  {
    id: '1',
    user_id: 'demo-user',
    name: 'Avocado Toast & Eggs',
    image_url:
      'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=400&q=80',
    calories: 485,
    protein: 22,
    carbs: 38,
    fat: 28,
    health_score: 8,
    meal_type: 'Breakfast',
    logged_at: new Date(new Date().setHours(8, 32, 0, 0)).toISOString(),
    meal_items: [
      { id: 'a', meal_id: '1', item_name: 'Sourdough', calories: 180, portion_size: 1 },
      { id: 'b', meal_id: '1', item_name: 'Avocado', calories: 160, portion_size: 1 },
      { id: 'c', meal_id: '1', item_name: 'Eggs', calories: 145, portion_size: 2 },
    ],
  },
  {
    id: '2',
    user_id: 'demo-user',
    name: 'Grilled Chicken Bowl',
    image_url:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80',
    calories: 620,
    protein: 48,
    carbs: 52,
    fat: 18,
    health_score: 9,
    meal_type: 'Lunch',
    logged_at: new Date(new Date().setHours(12, 45, 0, 0)).toISOString(),
    meal_items: [
      { id: 'd', meal_id: '2', item_name: 'Chicken', calories: 280, portion_size: 1 },
      { id: 'e', meal_id: '2', item_name: 'Rice', calories: 220, portion_size: 1 },
      { id: 'f', meal_id: '2', item_name: 'Veggies', calories: 120, portion_size: 1 },
    ],
  },
]

export interface SaveMealInput {
  name: string
  image_url?: string | null
  calories: number
  protein: number
  carbs: number
  fat: number
  health_score: number
  meal_type: MealType
  logged_at?: string
  items: Array<{ item_name: string; calories: number; portion_size: number }>
}

export function useNutrition(userId: string | undefined, selectedDate: Date, isDemo: boolean) {
  const [profile, setProfile] = useState<Profile>(FALLBACK_PROFILE)
  const [meals, setMeals] = useState<Meal[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    if (isDemo || !isSupabaseConfigured || !supabase) {
      const stored = getDemoProfile(userId)
      const dayStart = startOfDay(selectedDate).getTime()
      const dayEnd = endOfDay(selectedDate).getTime()
      const filtered = DEMO_MEALS.filter((m) => {
        const t = new Date(m.logged_at).getTime()
        return t >= dayStart && t <= dayEnd
      })
      setProfile(stored ?? FALLBACK_PROFILE)
      setMeals(filtered)
      setLoading(false)
      return
    }

    setLoading(true)
    const dayStart = startOfDay(selectedDate).toISOString()
    const dayEnd = endOfDay(selectedDate).toISOString()

    const [profileRes, mealsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase
        .from('meals')
        .select('*, meal_items(*)')
        .eq('user_id', userId)
        .gte('logged_at', dayStart)
        .lte('logged_at', dayEnd)
        .order('logged_at', { ascending: false }),
    ])

    if (profileRes.data) {
      const dbProfile = profileRes.data as Profile
      const cached = getCachedProfile(userId)
      if (cached?.is_onboarded && !dbProfile.is_onboarded) {
        setProfile(cached)
      } else {
        setProfile(dbProfile)
        if (dbProfile.is_onboarded) clearCachedProfile(userId)
      }
    }
    if (mealsRes.data) setMeals(mealsRes.data as Meal[])
    setLoading(false)
  }, [userId, selectedDate, isDemo])

  useEffect(() => {
    void load()
  }, [load])

  const totals: DailyTotals = useMemo(
    () =>
      meals.reduce(
        (acc, m) => ({
          calories: acc.calories + Number(m.calories),
          protein: acc.protein + Number(m.protein),
          carbs: acc.carbs + Number(m.carbs),
          fat: acc.fat + Number(m.fat),
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      ),
    [meals]
  )

  const saveMeal = useCallback(
    async (input: SaveMealInput) => {
      if (isDemo || !supabase || !userId) {
        const id = crypto.randomUUID()
        const meal: Meal = {
          id,
          user_id: userId ?? 'demo-user',
          name: input.name,
          image_url: input.image_url ?? null,
          calories: input.calories,
          protein: input.protein,
          carbs: input.carbs,
          fat: input.fat,
          health_score: input.health_score,
          meal_type: input.meal_type,
          logged_at: input.logged_at ?? new Date().toISOString(),
          meal_items: input.items.map((item, i) => ({
            id: `${id}-${i}`,
            meal_id: id,
            ...item,
          })),
        }
        setMeals((prev) => [meal, ...prev])
        return meal
      }

      const { data: meal, error } = await supabase
        .from('meals')
        .insert({
          user_id: userId,
          name: input.name,
          image_url: input.image_url ?? null,
          calories: input.calories,
          protein: input.protein,
          carbs: input.carbs,
          fat: input.fat,
          health_score: input.health_score,
          meal_type: input.meal_type,
          logged_at: input.logged_at ?? new Date().toISOString(),
        })
        .select()
        .single()

      if (error || !meal) throw error ?? new Error('Failed to save meal')

      const items: MealItem[] = []
      if (input.items.length) {
        const { data: inserted } = await supabase
          .from('meal_items')
          .insert(
            input.items.map((item) => ({
              meal_id: meal.id,
              item_name: item.item_name,
              calories: item.calories,
              portion_size: item.portion_size,
            }))
          )
          .select()
        if (inserted) items.push(...(inserted as MealItem[]))
      }

      const full = { ...(meal as Meal), meal_items: items }
      setMeals((prev) => [full, ...prev])
      return full
    },
    [isDemo, userId]
  )

  const deleteMeal = useCallback(
    async (mealId: string) => {
      if (!isDemo && supabase) {
        await supabase.from('meals').delete().eq('id', mealId)
      }
      setMeals((prev) => prev.filter((m) => m.id !== mealId))
    },
    [isDemo]
  )

  const uploadFoodPhoto = useCallback(
    async (userIdParam: string, file: Blob): Promise<string | null> => {
      if (isDemo || !supabase) {
        return URL.createObjectURL(file)
      }
      const path = `${userIdParam}/${Date.now()}.jpg`
      const { error } = await supabase.storage.from('food-photos').upload(path, file, {
        contentType: 'image/jpeg',
        upsert: false,
      })
      if (error) throw error
      const { data } = supabase.storage.from('food-photos').getPublicUrl(path)
      return data.publicUrl
    },
    [isDemo]
  )

  return {
    profile,
    meals,
    totals,
    loading,
    saveMeal,
    deleteMeal,
    uploadFoodPhoto,
    refresh: load,
  }
}
