create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  goal text not null default 'hypertrophy',
  experience_level text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.training_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  goal text not null default 'hypertrophy',
  cycle_length_weeks integer not null default 6 check (cycle_length_weeks > 0),
  split_count integer not null check (split_count between 1 and 7),
  rhythm_type text not null default 'custom',
  rhythm_train_days integer not null default 2 check (rhythm_train_days > 0),
  rhythm_rest_days integer not null default 1 check (rhythm_rest_days > 0),
  deload_interval_weeks integer not null default 6 check (deload_interval_weeks > 0),
  current_week integer not null default 1 check (current_week > 0),
  current_day_index integer not null default 1 check (current_day_index > 0),
  status text not null default 'active' check (status in ('active', 'deload')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.training_day_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.training_plans(id) on delete cascade,
  name text not null,
  muscle_groups text[] not null default array['自定义'],
  order_index integer not null check (order_index >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exercise_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  training_day_template_id uuid not null references public.training_day_templates(id) on delete cascade,
  name text not null,
  muscle_group text not null default '自定义',
  movement_type text not null default 'push' check (movement_type in ('push', 'pull', 'squat', 'hinge', 'isolation', 'core')),
  target_sets integer not null check (target_sets > 0),
  rep_min integer not null check (rep_min > 0),
  rep_max integer not null check (rep_max >= rep_min),
  target_rpe numeric not null check (target_rpe >= 1 and target_rpe <= 10),
  rest_seconds integer not null check (rest_seconds > 0),
  starting_weight numeric not null default 0,
  starting_weight_label text,
  progression_enabled boolean not null default true,
  order_index integer not null check (order_index >= 0),
  last_suggested_weight numeric,
  last_suggested_rep_target text,
  last_suggestion_type text,
  last_suggestion_reason text,
  weight_unit text not null default 'kg' check (weight_unit in ('kg', 'lbs', 'plate')),
  weight_increment numeric not null default 2.5 check (weight_increment > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.training_plans(id) on delete cascade,
  training_day_template_id uuid references public.training_day_templates(id) on delete set null,
  session_date date not null default current_date,
  session_type text not null check (session_type in ('training', 'rest', 'deload')),
  status text not null default 'planned' check (status in ('planned', 'completed')),
  fatigue_level text check (fatigue_level in ('low', 'medium', 'high')),
  soreness_level text check (soreness_level in ('none', 'mild', 'obvious')),
  sleep_quality text check (sleep_quality in ('poor', 'average', 'good')),
  total_volume numeric not null default 0,
  fatigue_status text check (fatigue_status in ('stable', 'high_intensity', 'high_fatigue')),
  fatigue_warning text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_session_id uuid not null references public.workout_sessions(id) on delete cascade,
  exercise_template_id uuid not null references public.exercise_templates(id) on delete cascade,
  note text,
  pain boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.set_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_log_id uuid not null references public.exercise_logs(id) on delete cascade,
  set_index integer not null check (set_index > 0),
  weight numeric not null default 0,
  reps integer not null default 0 check (reps >= 0),
  rpe numeric not null default 0 check (rpe >= 0 and rpe <= 10),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.progression_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_template_id uuid not null references public.exercise_templates(id) on delete cascade,
  based_on_exercise_log_id uuid references public.exercise_logs(id) on delete set null,
  suggestion_type text not null check (suggestion_type in ('add_weight', 'add_reps', 'maintain', 'reduce_load', 'deload', 'review_pain')),
  next_weight numeric not null default 0,
  next_rep_target text not null,
  reason text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.training_plans enable row level security;
alter table public.training_day_templates enable row level security;
alter table public.exercise_templates enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.exercise_logs enable row level security;
alter table public.set_logs enable row level security;
alter table public.progression_suggestions enable row level security;

create policy "Users can read own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users can insert own profile" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users can delete own profile" on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = id);

create policy "Users can manage own training plans" on public.training_plans
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage own training days" on public.training_day_templates
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage own exercise templates" on public.exercise_templates
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage own workout sessions" on public.workout_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage own exercise logs" on public.exercise_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage own set logs" on public.set_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage own progression suggestions" on public.progression_suggestions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index training_plans_user_id_idx on public.training_plans(user_id);
create index training_day_templates_plan_id_idx on public.training_day_templates(plan_id);
create index exercise_templates_training_day_template_id_idx on public.exercise_templates(training_day_template_id);
create index workout_sessions_plan_id_session_date_idx on public.workout_sessions(plan_id, session_date desc);
create index exercise_logs_workout_session_id_idx on public.exercise_logs(workout_session_id);
create index set_logs_exercise_log_id_idx on public.set_logs(exercise_log_id);
create index progression_suggestions_exercise_template_id_idx on public.progression_suggestions(exercise_template_id, created_at desc);
