-- =====================================================================
-- Busio Round 1: Customers, Messages, Calendar
-- Run once in the Supabase SQL Editor (after the Phase 1 and Phase 2 scripts).
-- =====================================================================

-- Internal staff only (everyone except external collaborators).
create function public.is_internal(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships m
                 where m.company_id = cid and m.user_id = (select auth.uid())
                   and m.role <> 'external');
$$;
revoke all on function public.is_internal(uuid) from public, anon;
grant execute on function public.is_internal(uuid) to authenticated;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  email text,
  phone text,
  org text,
  segment text,
  status text not null default 'lead' check (status in ('lead','active','inactive')),
  notes text,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (id, company_id)
);
create index customers_company_idx on public.customers (company_id, created_at desc);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  customer_id uuid not null,
  product_id uuid,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'USD',
  kind text not null default 'one_off' check (kind in ('one_off','subscription')),
  status text not null default 'active' check (status in ('active','cancelled','refunded')),
  purchased_at date not null default current_date,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (customer_id, company_id) references public.customers (id, company_id) on delete cascade,
  foreign key (product_id, company_id) references public.products (id, company_id) on delete set null (product_id)
);
create index purchases_customer_idx on public.purchases (customer_id);
create index purchases_product_idx on public.purchases (product_id);

create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  customer_id uuid not null,
  product_id uuid,
  subject text not null check (char_length(subject) between 1 and 200),
  details text,
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  priority text not null default 'normal' check (priority in ('low','normal','high')),
  assigned_to uuid,
  created_at timestamptz not null default now(),
  foreign key (customer_id, company_id) references public.customers (id, company_id) on delete cascade,
  foreign key (product_id, company_id) references public.products (id, company_id) on delete set null (product_id),
  foreign key (assigned_to, company_id) references public.memberships (id, company_id) on delete set null (assigned_to)
);
create index support_customer_idx on public.support_requests (customer_id);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  customer_id uuid not null,
  product_id uuid,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  foreign key (customer_id, company_id) references public.customers (id, company_id) on delete cascade,
  foreign key (product_id, company_id) references public.products (id, company_id) on delete set null (product_id)
);
create index feedback_customer_idx on public.feedback (customer_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  scope text not null check (scope in ('company','team','project')),
  scope_id uuid,
  author_id uuid,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  foreign key (author_id, company_id) references public.memberships (id, company_id) on delete set null (author_id)
);
create index messages_scope_idx on public.messages (company_id, scope, scope_id, created_at);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  event_date date not null,
  start_time time,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index events_company_idx on public.events (company_id, event_date);

-- ---------- Audit triggers ----------
create function public.audit_customer_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.write_audit(new.company_id, 'customer.created', 'customer', new.id,
    jsonb_build_object('name', new.name));
  return new;
end $$;
create trigger customers_audit after insert on public.customers
  for each row execute function public.audit_customer_created();

create function public.audit_purchase_recorded() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.write_audit(new.company_id, 'purchase.recorded', 'purchase', new.id,
    jsonb_build_object('amount', new.amount, 'currency', new.currency));
  return new;
end $$;
create trigger purchases_audit after insert on public.purchases
  for each row execute function public.audit_purchase_recorded();

-- ---------- Permissions ----------
grant select, insert, update, delete on
  public.customers, public.purchases, public.support_requests,
  public.feedback, public.messages, public.events to authenticated;

-- ---------- Row Level Security ----------
alter table public.customers enable row level security;
alter table public.purchases enable row level security;
alter table public.support_requests enable row level security;
alter table public.feedback enable row level security;
alter table public.messages enable row level security;
alter table public.events enable row level security;

create policy customers_select on public.customers for select to authenticated using (public.is_internal(company_id));
create policy customers_insert on public.customers for insert to authenticated with check (public.is_internal(company_id));
create policy customers_update on public.customers for update to authenticated using (public.is_internal(company_id)) with check (public.is_internal(company_id));
create policy customers_delete on public.customers for delete to authenticated using (public.is_admin(company_id));

create policy purchases_select on public.purchases for select to authenticated using (public.is_internal(company_id));
create policy purchases_insert on public.purchases for insert to authenticated with check (public.is_internal(company_id));
create policy purchases_update on public.purchases for update to authenticated using (public.is_internal(company_id)) with check (public.is_internal(company_id));
create policy purchases_delete on public.purchases for delete to authenticated using (public.is_manager_up(company_id));

create policy support_select on public.support_requests for select to authenticated using (public.is_internal(company_id));
create policy support_insert on public.support_requests for insert to authenticated with check (public.is_internal(company_id));
create policy support_update on public.support_requests for update to authenticated using (public.is_internal(company_id)) with check (public.is_internal(company_id));
create policy support_delete on public.support_requests for delete to authenticated using (public.is_manager_up(company_id));

create policy feedback_select on public.feedback for select to authenticated using (public.is_internal(company_id));
create policy feedback_insert on public.feedback for insert to authenticated with check (public.is_internal(company_id));
create policy feedback_delete on public.feedback for delete to authenticated using (public.is_manager_up(company_id));

create policy messages_select on public.messages for select to authenticated using (public.is_member(company_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (public.is_member(company_id) and exists (
    select 1 from public.memberships m
    where m.id = messages.author_id and m.user_id = (select auth.uid())));
create policy messages_delete on public.messages for delete to authenticated
  using (public.is_admin(company_id) or exists (
    select 1 from public.memberships m
    where m.id = messages.author_id and m.user_id = (select auth.uid())));

create policy events_select on public.events for select to authenticated using (public.is_member(company_id));
create policy events_insert on public.events for insert to authenticated with check (public.is_internal(company_id));
create policy events_update on public.events for update to authenticated
  using (public.is_manager_up(company_id) or created_by = (select auth.uid()))
  with check (public.is_manager_up(company_id) or created_by = (select auth.uid()));
create policy events_delete on public.events for delete to authenticated
  using (public.is_manager_up(company_id) or created_by = (select auth.uid()));
