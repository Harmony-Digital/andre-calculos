-- Planejamento pessoal do lançamento: conteúdo em catálogo versionado no app,
-- progresso persistido por calculista. Mover um card não ativa serviço externo.
create table public.launch_task_progress (
  id uuid not null default gen_random_uuid() unique,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  task_key text not null check (task_key in (
    'brand-briefing','brand-names','brand-name-choice','brand-professional',
    'identity-logo','identity-system','identity-portal','identity-materials',
    'product-demo','product-service','product-deadlines','product-support',
    'product-policies','product-security','product-notifications',
    'sales-prices','sales-offer','sales-pipeline','sales-payment-choice','sales-payment-sandbox',
    'marketing-page','marketing-channels','marketing-content','marketing-domain','marketing-metrics',
    'launch-pilot','launch-adjustments','launch-final-check','launch-release','launch-followup'
  )),
  status text not null check (status in ('todo','doing','done')),
  revision integer not null check (revision between 1 and 2147483646),
  updated_at timestamptz not null default clock_timestamp(),
  primary key (owner_id,task_key)
);
alter table public.launch_task_progress enable row level security;
revoke all on public.launch_task_progress from public,anon,authenticated,service_role;
grant select on public.launch_task_progress to authenticated;
create policy launch_task_progress_read on public.launch_task_progress
  for select to authenticated using (
    owner_id=(select auth.uid()) and (select public.is_calculator())
  );

-- Histórico mínimo da mudança, sem texto livre, documento ou dado comercial.
create table private.launch_task_changes (
  id uuid primary key default gen_random_uuid(),
  progress_id uuid not null references public.launch_task_progress(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  task_key text not null,
  before_status text not null check (before_status in ('todo','doing','done')),
  after_status text not null check (after_status in ('todo','doing','done')),
  revision integer not null,
  created_at timestamptz not null default clock_timestamp()
);
alter table private.launch_task_changes enable row level security;
revoke all on private.launch_task_changes from public,anon,authenticated,service_role;
create index launch_task_changes_progress_idx on private.launch_task_changes(progress_id);
create index launch_task_changes_owner_idx on private.launch_task_changes(owner_id);

create function public.save_launch_task_progress(target_task text,new_status text,expected_revision integer)
returns table(task_key text,status text,revision integer)
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); saved public.launch_task_progress%rowtype;
  before_status text; change_id uuid;
begin
  if actor is null or public.is_calculator() is not true then
    raise exception 'Acesso não autorizado';
  end if;
  perform p.id from public.profiles p where p.id=actor and p.role='calculator' for share;
  if not found then raise exception 'Acesso não autorizado'; end if;
  if target_task is null or target_task not in (
    'brand-briefing','brand-names','brand-name-choice','brand-professional',
    'identity-logo','identity-system','identity-portal','identity-materials',
    'product-demo','product-service','product-deadlines','product-support',
    'product-policies','product-security','product-notifications',
    'sales-prices','sales-offer','sales-pipeline','sales-payment-choice','sales-payment-sandbox',
    'marketing-page','marketing-channels','marketing-content','marketing-domain','marketing-metrics',
    'launch-pilot','launch-adjustments','launch-final-check','launch-release','launch-followup'
  ) or new_status is null or new_status not in ('todo','doing','done')
    or expected_revision is null or expected_revision not between 0 and 2147483645 then
    raise exception 'Tarefa ou situação inválida';
  end if;
  -- Serializa inclusive a primeira gravação, quando ainda não existe linha.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text||':launch:'||target_task,0));
  select * into saved from public.launch_task_progress p
    where p.owner_id=actor and p.task_key=target_task for update;
  if found then
    if saved.revision<>expected_revision then
      raise sqlstate 'PT409' using message='Esta tarefa mudou em outra sessão';
    end if;
    if saved.status=new_status then
      return query select saved.task_key,saved.status,saved.revision;
      return;
    end if;
    before_status:=saved.status;
    update public.launch_task_progress p set status=new_status,revision=p.revision+1,updated_at=clock_timestamp()
      where p.id=saved.id returning p.* into saved;
  else
    if expected_revision<>0 then
      raise sqlstate 'PT409' using message='Esta tarefa mudou em outra sessão';
    end if;
    before_status:=case when target_task='product-demo' then 'done' else 'todo' end;
    if before_status=new_status then
      return query select target_task,new_status,0;
      return;
    end if;
    insert into public.launch_task_progress(owner_id,task_key,status,revision)
      values(actor,target_task,new_status,1) returning * into saved;
  end if;
  insert into private.launch_task_changes(progress_id,owner_id,task_key,before_status,after_status,revision)
    values(saved.id,actor,target_task,before_status,new_status,saved.revision) returning id into change_id;
  insert into public.audit_log(actor_id,action,target_type,target_id)
    values(actor,'launch_task_moved','launch_task_change',change_id);
  return query select saved.task_key,saved.status,saved.revision;
end;
$$;
revoke all on function public.save_launch_task_progress(text,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.save_launch_task_progress(text,text,integer) to authenticated;
