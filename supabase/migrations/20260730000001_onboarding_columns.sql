-- Onboarding biometric columns for personalized targets

alter table public.profiles
  add column if not exists height_cm numeric,
  add column if not exists weight_kg numeric,
  add column if not exists age integer,
  add column if not exists gender text check (gender in ('male', 'female')),
  add column if not exists activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'heavy')),
  add column if not exists fitness_goal text check (fitness_goal in ('lose', 'maintain', 'gain')),
  add column if not exists is_onboarded boolean not null default false;
