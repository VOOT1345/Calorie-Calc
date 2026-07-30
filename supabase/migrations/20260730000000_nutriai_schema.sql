-- NutriAI initial schema

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  daily_calorie_goal integer not null default 2500,
  protein_goal integer not null default 150,
  carbs_goal integer not null default 250,
  fat_goal integer not null default 80,
  streak integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  image_url text,
  calories numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  health_score integer check (health_score between 1 and 10),
  meal_type text check (meal_type in ('Breakfast', 'Lunch', 'Dinner', 'Snack')),
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals(id) on delete cascade,
  item_name text not null,
  calories numeric not null default 0,
  portion_size numeric not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists meals_user_id_logged_at_idx on public.meals (user_id, logged_at desc);
create index if not exists meal_items_meal_id_idx on public.meal_items (meal_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.meals enable row level security;
alter table public.meal_items enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;

create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

drop policy if exists "Users can view own meals" on public.meals;
drop policy if exists "Users can insert own meals" on public.meals;
drop policy if exists "Users can update own meals" on public.meals;
drop policy if exists "Users can delete own meals" on public.meals;

create policy "Users can view own meals"
  on public.meals for select using (auth.uid() = user_id);
create policy "Users can insert own meals"
  on public.meals for insert with check (auth.uid() = user_id);
create policy "Users can update own meals"
  on public.meals for update using (auth.uid() = user_id);
create policy "Users can delete own meals"
  on public.meals for delete using (auth.uid() = user_id);

drop policy if exists "Users can view own meal items" on public.meal_items;
drop policy if exists "Users can insert own meal items" on public.meal_items;
drop policy if exists "Users can update own meal items" on public.meal_items;
drop policy if exists "Users can delete own meal items" on public.meal_items;

create policy "Users can view own meal items"
  on public.meal_items for select using (
    exists (select 1 from public.meals where meals.id = meal_items.meal_id and meals.user_id = auth.uid())
  );
create policy "Users can insert own meal items"
  on public.meal_items for insert with check (
    exists (select 1 from public.meals where meals.id = meal_items.meal_id and meals.user_id = auth.uid())
  );
create policy "Users can update own meal items"
  on public.meal_items for update using (
    exists (select 1 from public.meals where meals.id = meal_items.meal_id and meals.user_id = auth.uid())
  );
create policy "Users can delete own meal items"
  on public.meal_items for delete using (
    exists (select 1 from public.meals where meals.id = meal_items.meal_id and meals.user_id = auth.uid())
  );

insert into storage.buckets (id, name, public)
values ('food-photos', 'food-photos', true)
on conflict (id) do nothing;

drop policy if exists "Users can upload own food photos" on storage.objects;
drop policy if exists "Anyone can view food photos" on storage.objects;
drop policy if exists "Users can delete own food photos" on storage.objects;

create policy "Users can upload own food photos"
  on storage.objects for insert with check (
    bucket_id = 'food-photos' and auth.uid()::text = (storage.foldername(name))[1]
  );
create policy "Anyone can view food photos"
  on storage.objects for select using (bucket_id = 'food-photos');
create policy "Users can delete own food photos"
  on storage.objects for delete using (
    bucket_id = 'food-photos' and auth.uid()::text = (storage.foldername(name))[1]
  );
