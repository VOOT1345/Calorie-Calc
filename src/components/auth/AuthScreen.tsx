import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Loader2, Leaf, Sparkles, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { isSupabaseConfigured } from '@/lib/supabase'
import { getPasswordRules, isPasswordValid } from '@/lib/password'
import { getEmailError, isEmailValid } from '@/lib/email'
import { APP_NAME } from '@/lib/brand'
import { cn, formatApiError } from '@/lib/utils'

interface AuthScreenProps {
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (email: string, password: string) => Promise<void>
}

export function AuthScreen({ onSignIn, onSignUp }: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const passwordRules = getPasswordRules(password)
  const passwordsMatch = password === confirmPassword
  const emailError = email.length > 0 ? getEmailError(email) : null
  const showEmailError = email.length > 0 && emailError !== null
  const showMismatch =
    mode === 'signup' && confirmPassword.length > 0 && !passwordsMatch
  const signupPasswordValid =
    mode === 'signup'
      ? isPasswordValid(password) && confirmPassword.length > 0 && passwordsMatch
      : true
  const formValid = isEmailValid(email) && signupPasswordValid

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!isSupabaseConfigured) {
      toast.error('Supabase is not configured. Add your credentials to .env and restart.')
      return
    }

    const trimmedEmail = email.trim()
    const emailValidationError = getEmailError(trimmedEmail)
    if (emailValidationError) {
      toast.error(emailValidationError)
      return
    }

    if (mode === 'signup' && !isPasswordValid(password)) {
      toast.error('Password does not meet the requirements below.')
      return
    }

    if (mode === 'signup' && password !== confirmPassword) {
      toast.error('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'signin') {
        await onSignIn(trimmedEmail, password)
        toast.success('Welcome back!')
      } else {
        await onSignUp(trimmedEmail, password)
        toast.success('Account created!')
      }
    } catch (err) {
      toast.error(formatApiError(err, 'Authentication failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app-shell grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border-subtle p-12 lg:flex">
        <div className="absolute inset-0 bg-gradient-to-br from-accent/8 via-transparent to-transparent" />
        <div className="absolute -right-20 top-1/3 h-72 w-72 rounded-full bg-accent/10 blur-3xl float-slow" />
        <div className="absolute -left-10 bottom-1/4 h-56 w-56 rounded-full bg-protein/10 blur-3xl float-slow" style={{ animationDelay: '1.5s' }} />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft border border-accent/20">
              <Leaf className="h-5 w-5 text-accent" />
            </div>
            <span className="font-display text-2xl font-bold">
              Calorie<span className="text-accent">Calc</span>
            </span>
          </div>
        </div>

        <div className="relative max-w-md space-y-6">
          <h1 className="font-display text-5xl font-bold leading-tight tracking-tight">
            Snap food.
            <br />
            <span className="text-accent">Know your macros.</span>
          </h1>
          <p className="text-lg text-ink-muted leading-relaxed">
            Upload a meal photo and let Gemini Vision identify every item, estimate portions, and calculate your nutrition instantly.
          </p>
          <ul className="space-y-3 text-sm text-ink-muted">
            {['AI food recognition', 'Calorie & macro tracking', 'Daily progress dashboard'].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 shrink-0 text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-ink-faint">© {APP_NAME} · Powered by Gemini</p>
      </div>

      <div className="flex items-center justify-center px-6 py-12 lg:px-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="mb-8 lg:hidden text-center">
            <h1 className="font-display text-3xl font-bold">
              Calorie<span className="text-accent">Calc</span>
            </h1>
          </div>

          <div className="mb-8">
            <h2 className="font-display text-2xl font-bold text-ink">
              {mode === 'signin' ? 'Welcome back' : 'Create account'}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {mode === 'signin'
                ? 'Sign in to access your nutrition dashboard'
                : 'Start tracking your meals with AI'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink-muted">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={cn(
                  'input-field',
                  showEmailError && 'border-danger/50 focus:border-danger focus:ring-danger/20'
                )}
              />
              {showEmailError && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-danger">
                  <X className="h-3.5 w-3.5 shrink-0" />
                  {emailError}
                </p>
              )}
              {email.length > 0 && !emailError && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-accent">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  Valid email format
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink-muted">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field"
              />

              {mode === 'signup' && password.length > 0 && (
                <ul className="mt-3 space-y-1.5 rounded-xl border border-border-subtle bg-bg-soft/50 p-3">
                  {passwordRules.map((rule) => (
                    <li
                      key={rule.label}
                      className={cn(
                        'flex items-center gap-2 text-xs transition-colors',
                        rule.met ? 'text-accent' : 'text-ink-faint'
                      )}
                    >
                      {rule.met ? (
                        <Check className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <X className="h-3.5 w-3.5 shrink-0 opacity-50" />
                      )}
                      {rule.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {mode === 'signup' && (
              <div>
                <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-ink-muted">
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className={cn(
                    'input-field',
                    showMismatch && 'border-danger/50 focus:border-danger focus:ring-danger/20'
                  )}
                />
                {showMismatch && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-danger">
                    <X className="h-3.5 w-3.5 shrink-0" />
                    Passwords do not match
                  </p>
                )}
                {confirmPassword.length > 0 && passwordsMatch && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-accent">
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    Passwords match
                  </p>
                )}
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-11"
              disabled={loading || !formValid}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </Button>
          </form>

          <button
            type="button"
            className="mt-4 w-full text-center text-sm text-ink-muted transition-colors hover:text-accent"
            onClick={() => {
              setMode((m) => (m === 'signin' ? 'signup' : 'signin'))
              setEmail('')
              setPassword('')
              setConfirmPassword('')
            }}
          >
            {mode === 'signin' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </button>
        </motion.div>
      </div>
    </div>
  )
}
