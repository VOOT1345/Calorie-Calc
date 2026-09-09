# Calorie-Calc

Mobile-first Cal AI–style nutrition tracker with Gemini Vision food scanning and Supabase backend.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Framer Motion, Lucide, Radix UI
- Supabase (Auth, Postgres, Storage)
- Google Gemini (`gemini-1.5-flash`) via `@google/generative-ai`

## Quick start

```bash
npm install
cp .env.example .env
npm run dev
```

Without API keys the app runs in **demo mode** (mock meals + mock Gemini analysis).

## Environment

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_GEMINI_API_KEY=your-gemini-api-key
```

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com)
2. Open **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql)
3. Enable Email auth under **Authentication → Providers**
4. Confirm the `food-photos` storage bucket exists (created by the SQL script)

## Features

- Dark mobile dashboard with calorie ring + macro gauges
- Date tabs: Today / Yesterday / custom date
- Streak badge + floating `+` meal logger
- Camera / upload / manual AI analysis
- Interactive item callouts, health score, serving adjuster
- Fix Results → Gemini re-analysis
- RLS-protected `profiles`, `meals`, `meal_items`

## Scripts

| Command        | Description              |
|----------------|--------------------------|
| `npm run dev`  | Start Vite dev server    |
| `npm run build`| Typecheck + production build |
| `npm run preview` | Preview production build |
