create table if not exists public.scenarios (
 id uuid primary key,
 name text not null,
 workload jsonb not null,
 created_at timestamptz not null default now()
);
alter table public.scenarios enable row level security;
