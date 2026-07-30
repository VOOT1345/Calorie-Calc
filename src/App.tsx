import { useMemo, useState } from 'react'
import { format, isToday, isYesterday } from 'date-fns'
import { Toaster, toast } from 'sonner'
import { Header } from '@/components/dashboard/Header'
import { CalorieProgressCard } from '@/components/dashboard/CalorieProgressCard'
import { MealList } from '@/components/dashboard/MealList'
import { ScannerModal } from '@/components/scanner/ScannerModal'
import { AuthScreen } from '@/components/auth/AuthScreen'
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard'
import { AuthProvider, useAuth } from '@/hooks/useAuth'
import { useProfile } from '@/hooks/useProfile'
import { useNutrition } from '@/hooks/useNutrition'
import {
  getAccountStartDate,
  getDayAccessStatus,
  getEmptyDayMessage,
  isBeforeAccount,
} from '@/lib/date-access'
import { APP_NAME, APP_TAGLINE } from '@/lib/brand'
import type { DateTab } from '@/types'

function Dashboard() {
  const { user, isDemo, signOut } = useAuth()
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [dateTab, setDateTab] = useState<DateTab>('today')
  const [scannerOpen, setScannerOpen] = useState(false)

  const { profile, meals, totals, loading, saveMeal, deleteMeal, uploadFoodPhoto } =
    useNutrition(user?.id, selectedDate, isDemo)

  const accountStartDate = useMemo(
    () => getAccountStartDate(profile.created_at),
    [profile.created_at]
  )

  const dayStatus = getDayAccessStatus(selectedDate, accountStartDate, meals.length)
  const isInactiveDay = dayStatus === 'before-account'
  const emptyDayMessage = getEmptyDayMessage(selectedDate, accountStartDate)

  const dateLabel = useMemo(() => {
    if (isToday(selectedDate)) return 'Today'
    if (isYesterday(selectedDate)) return 'Yesterday'
    return format(selectedDate, 'EEEE, MMMM d')
  }, [selectedDate])

  if (!user || !profile) return null

  return (
    <div className="app-shell min-h-screen">
      <Header
        streak={profile.streak}
        isDemo={isDemo}
        dateTab={dateTab}
        selectedDate={selectedDate}
        accountStartDate={accountStartDate}
        onDateChange={(tab, date) => {
          setDateTab(tab)
          setSelectedDate(date)
        }}
        onLogMeal={() => {
          if (isBeforeAccount(selectedDate, accountStartDate)) {
            toast.message('Cannot log meals for this day', {
              description: emptyDayMessage.description,
            })
            return
          }
          setScannerOpen(true)
        }}
        onSettings={() => {
          if (isDemo) {
            toast.message('Demo mode', {
              description: 'Configure Supabase to enable account settings.',
            })
            return
          }
          void signOut()
          toast.success('Signed out')
        }}
      />

      <main className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
        <div className="mb-8">
          <p className="text-sm font-medium text-accent">{dateLabel}</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink lg:text-4xl">
            Your nutrition dashboard
          </h1>
          {isInactiveDay && (
            <p className="mt-2 text-sm text-ink-faint">
              Tracking available from {format(accountStartDate, 'MMMM d, yyyy')} onward
            </p>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_420px] xl:grid-cols-[1fr_480px]">
          <div className="space-y-8">
            {loading ? (
              <div className="surface-card-static h-80 animate-pulse" />
            ) : (
              <CalorieProgressCard
                profile={profile}
                totals={totals}
                inactiveDay={isInactiveDay}
                inactiveMessage={emptyDayMessage.description}
              />
            )}
          </div>

          <div>
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="surface-card-static h-28 animate-pulse" />
                ))}
              </div>
            ) : (
              <MealList
                meals={meals}
                selectedDate={selectedDate}
                accountStartDate={accountStartDate}
                onLogMeal={() => setScannerOpen(true)}
                onDelete={(id) => {
                  void deleteMeal(id)
                  toast.success('Meal removed')
                }}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-border-subtle py-6 text-center text-xs text-ink-faint">
        {APP_NAME} · {APP_TAGLINE}
      </footer>

      <ScannerModal
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        userId={user.id}
        onSaveMeal={saveMeal}
        uploadFoodPhoto={uploadFoodPhoto}
      />
    </div>
  )
}

function AppContent() {
  const auth = useAuth()
  const { loading: profileLoading, isOnboarded, completeOnboarding } = useProfile(
    auth.user?.id,
    auth.isDemo
  )

  if (auth.loading || (auth.user && profileLoading)) {
    return (
      <div className="app-shell flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    )
  }

  if (!auth.user) {
    return <AuthScreen onSignIn={auth.signIn} onSignUp={auth.signUp} />
  }

  if (!isOnboarded) {
    return <OnboardingWizard onComplete={completeOnboarding} />
  }

  return <Dashboard />
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster
        theme="dark"
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--color-bg-elevated)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-ink)',
          },
        }}
      />
      <AppContent />
    </AuthProvider>
  )
}
