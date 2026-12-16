-- =====================================================================
-- Busio Round 3: Finance and HR
-- Run once in the Supabase SQL Editor, after the earlier scripts.
-- =====================================================================

alter table public.projects add column budget numeric(14,2) check (budget is null or budget >= 0);
alter table public.projects add column budget_currency text not null default 'USD';
alter table public.purchases add column billing_interval text check (billing_interval in ('monthly','yearly'));

-- The current user's membership id in a company (null if not a member).
create function public.my_membership(cid uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.id from public.memberships m
  where m.company_id = cid and m.user_id = (select auth.uid()) limit 1;
$$;
revoke all on function public.my_membership(uuid) from public, anon;
grant execute on function public.my_membership(uuid) to authenticated;

-- ---------- Finance ----------
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  description text not null check (char_length(description) between 1 and 200),
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'USD',
  category text not null default 'Other',
  expense_date date not null default current_date,
  project_id uuid,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (project_id, company_id) references public.projects (id, company_id) on delete set null (project_id)
);
create index expenses_company_idx on public.expenses (company_id, expense_date desc);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  customer_id uuid not null,
  product_id uuid,
  number text not null,
  status text not null default 'draft' check (status in ('draft','sent','paid','void')),
  currency text not null default 'USD',
  issue_date date not null default current_date,
  due_date date,
  notes text,
  purchase_id uuid references public.purchases(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (id, company_id),
  unique (company_id, number),
  foreign key (customer_id, company_id) references public.customers (id, company_id),
  foreign key (product_id, company_id) references public.products (id, company_id) on delete set null (product_id)
);
create index invoices_company_idx on public.invoices (company_id, created_at desc);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  invoice_id uuid not null,
  description text not null check (char_length(description) between 1 and 200),
  quantity numeric(12,2) not null default 1 check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  foreign key (invoice_id, company_id) references public.invoices (id, company_id) on delete cascade
);
create index invoice_items_invoice_idx on public.invoice_items (invoice_id);

-- ---------- HR ----------
create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  membership_id uuid not null,
  type text not null default 'annual' check (type in ('annual','sick','unpaid','other')),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  reason text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (membership_id, company_id) references public.memberships (id, company_id) on delete cascade,
  foreign key (decided_by, company_id) references public.memberships (id, company_id) on delete set null (decided_by)
);
create index leave_company_idx on public.leave_requests (company_id, start_date);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  department text,
  description text,
  status text not null default 'open' check (status in ('open','closed')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (id, company_id)
);

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  job_id uuid not null,
  name text not null check (char_length(name) between 1 and 160),
  email text,
  phone text,
  stage text not null default 'applied' check (stage in ('applied','screening','interview','offer','hired','rejected')),
  interview_date date,
  notes text,
  created_at timestamptz not null default now(),
  foreign key (job_id, company_id) references public.jobs (id, company_id) on delete cascade
);
create index candidates_job_idx on public.candidates (job_id);

create table public.onboarding_tasks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  membership_id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (membership_id, company_id) references public.memberships (id, company_id) on delete cascade
);
create index onboarding_member_idx on public.onboarding_tasks (membership_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  membership_id uuid not null,
  reviewer_id uuid,
  period text not null,
  rating int not null check (rating between 1 and 5),
  strengths text,
  improvements text,
  created_at timestamptz not null default now(),
  foreign key (membership_id, company_id) references public.memberships (id, company_id) on delete cascade,
  foreign key (reviewer_id, company_id) references public.memberships (id, company_id) on delete set null (reviewer_id)
);
create index reviews_member_idx on public.reviews (membership_id);

-- ---------- Audit triggers ----------
create function public.audit_expense_logged() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.write_audit(new.company_id, 'expense.logged', 'expense', new.id,
    jsonb_build_object('description', new.description, 'amount', new.amount, 'currency', new.currency));
  return new;
end $$;
create trigger expenses_audit after insert on public.expenses
  for each row execute function public.audit_expense_logged();

create function public.audit_invoice_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform public.write_audit(new.company_id, 'invoice.created', 'invoice', new.id,
      jsonb_build_object('number', new.number));
  elsif new.status is distinct from old.status then
    perform public.write_audit(new.company_id, 'invoice.status_changed', 'invoice', new.id,
      jsonb_build_object('number', new.number, 'to', new.status));
  end if;
  return new;
end $$;
create trigger invoices_audit after insert or update on public.invoices
  for each row execute function public.audit_invoice_change();

create function public.audit_leave_decided() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status and old.status = 'pending' then
    perform public.write_audit(new.company_id, 'leave.decided', 'leave', new.id,
      jsonb_build_object('status', new.status));
  end if;
  return new;
end $$;
create trigger leave_audit after update on public.leave_requests
  for each row execute function public.audit_leave_decided();

-- ---------- Permissions ----------
grant select, insert, update, delete on
  public.expenses, public.invoices, public.invoice_items, public.leave_requests,
  public.jobs, public.candidates, public.onboarding_tasks, public.reviews to authenticated;

-- ---------- Row Level Security ----------
alter table public.expenses enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.leave_requests enable row level security;
alter table public.jobs enable row level security;
alter table public.candidates enable row level security;
alter table public.onboarding_tasks enable row level security;
alter table public.reviews enable row level security;

-- Finance: owners, admins and managers only.
create policy expenses_all on public.expenses for all to authenticated
  using (public.is_manager_up(company_id)) with check (public.is_manager_up(company_id));
create policy invoices_all on public.invoices for all to authenticated
  using (public.is_manager_up(company_id)) with check (public.is_manager_up(company_id));
create policy invoice_items_all on public.invoice_items for all to authenticated
  using (public.is_manager_up(company_id)) with check (public.is_manager_up(company_id));

-- Leave: everyone sees and requests their own; managers and above see and decide all.
create policy leave_select on public.leave_requests for select to authenticated
  using (public.is_manager_up(company_id) or membership_id = public.my_membership(company_id));
create policy leave_insert on public.leave_requests for insert to authenticated
  with check (public.is_internal(company_id)
              and membership_id = public.my_membership(company_id) and status = 'pending');
create policy leave_update on public.leave_requests for update to authenticated
  using (public.is_manager_up(company_id)) with check (public.is_manager_up(company_id));
create policy leave_delete on public.leave_requests for delete to authenticated
  using (public.is_admin(company_id)
         or (membership_id = public.my_membership(company_id) and status = 'pending'));

-- Recruitment: internal staff can see open jobs; managers and above run the pipeline.
create policy jobs_select on public.jobs for select to authenticated using (public.is_internal(company_id));
create policy jobs_write on public.jobs for all to authenticated
  using (public.is_manager_up(company_id)) with check (public.is_manager_up(company_id));
create policy candidates_all on public.candidates for all to authenticated
  using (public.is_manager_up(company_id)) with check (public.is_manager_up(company_id));

-- Onboarding: each person sees and ticks their own list; managers manage all.
create policy onboarding_select on public.onboarding_tasks for select to authenticated
  using (public.is_manager_up(company_id) or membership_id = public.my_membership(company_id));
create policy onboarding_insert on public.onboarding_tasks for insert to authenticated
  with check (public.is_manager_up(company_id));
create policy onboarding_update on public.onboarding_tasks for update to authenticated
  using (public.is_manager_up(company_id) or membership_id = public.my_membership(company_id))
  with check (public.is_manager_up(company_id) or membership_id = public.my_membership(company_id));
create policy onboarding_delete on public.onboarding_tasks for delete to authenticated
  using (public.is_manager_up(company_id));

-- Reviews: the person reviewed and managers and above can read; only managers write.
create policy reviews_select on public.reviews for select to authenticated
  using (public.is_manager_up(company_id) or membership_id = public.my_membership(company_id));
create policy reviews_insert on public.reviews for insert to authenticated
  with check (public.is_manager_up(company_id));
create policy reviews_delete on public.reviews for delete to authenticated
  using (public.is_admin(company_id));
