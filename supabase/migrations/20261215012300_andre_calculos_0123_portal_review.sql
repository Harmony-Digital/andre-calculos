-- Área isolada da avaliação fictícia. Nenhum acesso direto a partir do navegador.
create table private.portal_review (
  singleton boolean primary key default true check (singleton),
  revision integer not null default 0 check (revision >= 0),
  content jsonb,
  updated_at timestamptz not null default now(),
  check ((revision = 0 and content is null) or
    (revision > 0 and content is not null and jsonb_typeof(content) = 'object'
      and content ?& array['orders','settings','audit','clients']
      and jsonb_typeof(content->'orders') = 'array'
      and jsonb_typeof(content->'audit') = 'array'
      and jsonb_typeof(content->'settings') = 'object'
      and jsonb_typeof(content->'clients') = 'object'
      and octet_length(content::text) <= 4000000))
);
alter table private.portal_review enable row level security;
revoke all on private.portal_review from public, anon, authenticated, service_role;
insert into private.portal_review(singleton) values (true);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('andre-validacao-dezembro','andre-validacao-dezembro',false,3000000,
  array['application/pdf','image/jpeg','image/png','application/octet-stream']);

-- O servidor verifica a sessão e os papéis. Estas funções só aceitam os
-- perfis reservados e param se outra conta passar a existir neste banco.
create function private.review_actor(actor uuid) returns boolean
language sql stable security invoker set search_path='' as $$
  select actor in (
      '6d07e560-0010-4000-8000-000000000001'::uuid,
      '6d07e560-0010-4000-8000-000000000002'::uuid,
      '6d07e560-0010-4000-8000-000000000003'::uuid)
    and count(*) = 3 and count(*) filter (where
      (id in ('6d07e560-0010-4000-8000-000000000001','6d07e560-0010-4000-8000-000000000003') and role='client')
      or (id='6d07e560-0010-4000-8000-000000000002' and role='calculator')
    ) = 3 from public.profiles;
$$;
revoke all on function private.review_actor(uuid) from public, anon, authenticated, service_role;

create function public.read_portal_review(actor uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if private.review_actor(actor) is not true then raise exception 'Acesso indisponível'; end if;
  return (select jsonb_build_object('revision',revision,'content',content)
    from private.portal_review where singleton);
end;
$$;
revoke all on function public.read_portal_review(uuid) from public, anon, authenticated, service_role;
grant execute on function public.read_portal_review(uuid) to service_role;

create function public.save_portal_review(actor uuid, expected_revision integer, payload jsonb, event_name text)
returns integer language plpgsql security definer set search_path='' as $$
declare saved integer;
begin
  if private.review_actor(actor) is not true or expected_revision is null or payload is null
    or event_name is null or event_name not in ('seed','batch','order','settings','file')
    or (event_name='seed') is distinct from (expected_revision=0)
    or (event_name='settings' and actor<>'6d07e560-0010-4000-8000-000000000002')
    or (event_name='batch' and actor='6d07e560-0010-4000-8000-000000000002')
  then raise exception 'Acesso indisponível'; end if;
  update private.portal_review set content=payload,revision=revision+1,updated_at=clock_timestamp()
    where singleton and revision=expected_revision returning revision into saved;
  if not found then return 0; end if;
  insert into public.audit_log(actor_id,action,target_type)
    values(actor,'validation_review_'||event_name,'portal_review');
  return saved;
end;
$$;
revoke all on function public.save_portal_review(uuid,integer,jsonb,text) from public, anon, authenticated, service_role;
grant execute on function public.save_portal_review(uuid,integer,jsonb,text) to service_role;
