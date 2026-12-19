create type public.task_status as enum ('todo', 'in_progress', 'done');

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  status public.task_status not null default 'todo',
  created_at timestamptz not null default now()
);

alter table public.tasks enable row level security;

-- Drop default privileges such as TRUNCATE, then grant only what the app needs.
revoke all on public.tasks from anon, authenticated;
grant select, insert, update, delete on public.tasks to anon;

-- The board is shared by everyone: there is no login yet.
create policy "anon can read tasks" on public.tasks for select to anon using (true);
create policy "anon can insert tasks" on public.tasks for insert to anon with check (true);
create policy "anon can update tasks" on public.tasks for update to anon using (true) with check (true);
create policy "anon can delete tasks" on public.tasks for delete to anon using (true);
