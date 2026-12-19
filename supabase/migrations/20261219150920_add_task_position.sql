-- One order for the whole board. Each column shows its tasks in this order.
create sequence public.tasks_position_seq;

-- numeric, so there is always room for a value between two neighbors.
alter table public.tasks add column position numeric;

update public.tasks
set position = ranked.position
from (
  select id, row_number() over (order by created_at, id) as position
  from public.tasks
) as ranked
where tasks.id = ranked.id;

select setval(
  'public.tasks_position_seq',
  (select count(*) + 1 from public.tasks),
  false
);

-- The default puts new tasks last.
alter table public.tasks
  alter column position set default nextval('public.tasks_position_seq'),
  alter column position set not null,
  add constraint tasks_position_key unique (position);

alter sequence public.tasks_position_seq owned by public.tasks.position;

revoke all on sequence public.tasks_position_seq from anon, authenticated;
grant usage on sequence public.tasks_position_seq to anon;

-- Moves a task right before another one, or to the end when that one is omitted
-- or already deleted. Returns false when the task itself no longer exists.
create function public.move_task(
  task_id uuid,
  new_status public.task_status,
  before_id uuid default null
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  next_position numeric;
  previous_position numeric;
  new_position numeric;
begin
  -- One move at a time, so two moves never pick the same position.
  perform pg_advisory_xact_lock(hashtext('public.move_task'));

  select position into next_position
  from public.tasks
  where id = before_id and id <> task_id;

  if next_position is null then
    new_position := nextval('public.tasks_position_seq');
  else
    select max(position) into previous_position
    from public.tasks
    where position < next_position and id <> task_id;

    new_position := coalesce(
      (previous_position + next_position) * 0.5,
      next_position - 1
    );
  end if;

  update public.tasks
  set status = new_status, position = new_position
  where id = task_id;

  return found;
end;
$$;

revoke execute on function public.move_task from public, anon, authenticated;
grant execute on function public.move_task to anon;
