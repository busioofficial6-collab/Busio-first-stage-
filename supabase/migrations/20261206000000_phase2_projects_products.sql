-- =====================================================================
-- Busio Phase 2: Projects, Tasks, Products
-- Run once in the Supabase SQL Editor (after the Phase 1 script).
-- =====================================================================

create type public.project_status as enum ('planning','active','on_hold','completed');
create type public.task_status as enum ('todo','doing','done');
create type public.product_status as enum ('in_development','launched','retired');

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text,
  objective text,
  status public.project_status not null default 'planning',
  manager_id uuid,
  due_date date,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (id, company_id),
  foreign key (manager_id, company_id) references public.memberships (id, company_id) on delete set null (manager_id)
);
create index projects_company_idx on public.projects (company_id, created_at desc);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  status public.task_status not null default 'todo',
  assignee_id uuid,
  due_date date,
  created_at timestamptz not null default now(),
  foreign key (project_id, company_id) references public.projects (id, company_id) on delete cascade,
  foreign key (assignee_id, company_id) references public.memberships (id, company_id) on delete set null (assignee_id)
);
create index tasks_project_idx on public.tasks (project_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text,
  status public.product_status not null default 'in_development',
  version text not null default '1.0',
  price numeric(14,2) check (price is null or price >= 0),
  currency text not null default 'USD',
  project_id uuid,
  manager_id uuid,
  launched_at date,
  created_at timestamptz not null default now(),
  unique (id, company_id),
  foreign key (project_id, company_id) references public.projects (id, company_id) on delete set null (project_id),
  foreign key (manager_id, company_id) references public.memberships (id, company_id) on delete set null (manager_id)
);
create index products_company_idx on public.products (company_id, created_at desc);

-- ---------- Audit triggers ----------
create function public.audit_project_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform public.write_audit(new.company_id, 'project.created', 'project', new.id,
      jsonb_build_object('name', new.name));
  elsif new.status is distinct from old.status then
    perform public.write_audit(new.company_id, 'project.status_changed', 'project', new.id,
      jsonb_build_object('name', new.name, 'from', old.status, 'to', new.status));
  end if;
  return new;
end $$;
create trigger projects_audit after insert or update on public.projects
  for each row execute function public.audit_project_change();

create function public.audit_product_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.write_audit(new.company_id, 'product.created', 'product', new.id,
    jsonb_build_object('name', new.name, 'status', new.status));
  return new;
end $$;
create trigger products_audit after insert on public.products
  for each row execute function public.audit_product_created();

-- ---------- Permissions (the API needs these grants) ----------
grant select, insert, update, delete on public.projects, public.tasks, public.products to authenticated;

-- ---------- Row Level Security ----------
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.products enable row level security;

create policy projects_select on public.projects for select to authenticated
  using (public.is_member(company_id));
create policy projects_insert on public.projects for insert to authenticated
  with check (public.is_manager_up(company_id));
create policy projects_update on public.projects for update to authenticated
  using (public.is_manager_up(company_id)) with check (public.is_manager_up(company_id));
create policy projects_delete on public.projects for delete to authenticated
  using (public.is_admin(company_id));

create policy tasks_select on public.tasks for select to authenticated
  using (public.is_member(company_id));
create policy tasks_insert on public.tasks for insert to authenticated
  with check (public.is_manager_up(company_id));
-- Managers can edit any task. Employees can update only tasks assigned to them.
create policy tasks_update on public.tasks for update to authenticated
  using (public.is_manager_up(company_id)
         or exists (select 1 from public.memberships m
                    where m.id = tasks.assignee_id and m.user_id = (select auth.uid())))
  with check (public.is_manager_up(company_id)
         or exists (select 1 from public.memberships m
                    where m.id = tasks.assignee_id and m.user_id = (select auth.uid())));
create policy tasks_delete on public.tasks for delete to authenticated
  using (public.is_manager_up(company_id));

create policy products_select on public.products for select to authenticated
  using (public.is_member(company_id));
create policy products_insert on public.products for insert to authenticated
  with check (public.is_manager_up(company_id));
create policy products_update on public.products for update to authenticated
  using (public.is_manager_up(company_id)) with check (public.is_manager_up(company_id));
create policy products_delete on public.products for delete to authenticated
  using (public.is_admin(company_id));
