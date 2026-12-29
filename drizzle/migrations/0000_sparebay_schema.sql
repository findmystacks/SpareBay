create type public.app_role as enum ('admin','owner','business');
create type public.booking_status as enum ('requested','approved','rejected','expired','cancelled','active','completed');
create type public.payment_status as enum ('unpaid','paid','refunded');
create type public.listing_verification as enum ('pending','verified','rejected');
create type public.listing_availability as enum ('open','paused');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  company_name text,
  created_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  store_name text not null check (char_length(store_name) between 2 and 120),
  address text not null check (char_length(address) between 5 and 300),
  neighbourhood text,
  description text check (description is null or char_length(description) <= 1000),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  capacity_units integer not null check (capacity_units between 1 and 100000),
  price_day numeric(10,2) not null check (price_day > 0),
  price_week numeric(10,2) not null check (price_week > 0),
  price_month numeric(10,2) not null check (price_month > 0),
  availability public.listing_availability not null default 'open',
  verification public.listing_verification not null default 'pending',
  rejection_reason text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_owner_idx on public.listings (owner_id, created_at desc);
create index listings_verification_idx on public.listings (verification, availability);
grant select on public.listings to anon;
grant select, insert, update, delete on public.listings to authenticated;
grant all on public.listings to service_role;
alter table public.listings enable row level security;
create policy "Anon reads verified listings" on public.listings for select to anon using (verification = 'verified');
create policy "Users read visible listings" on public.listings for select to authenticated
  using (verification = 'verified' or owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owners create listings" on public.listings for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'owner')));
create policy "Owners or admins update listings" on public.listings for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owners delete listings" on public.listings for delete to authenticated using (owner_id = (select auth.uid()));

create or replace function public.guard_listing() returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if auth.uid() is null or public.has_role(auth.uid(), 'admin') then return new; end if;
  if tg_op = 'INSERT' then
    new.verification := 'pending'; new.rejection_reason := null; new.is_demo := false;
  else
    new.owner_id := old.owner_id; new.is_demo := old.is_demo;
    if old.verification = 'rejected' then
      new.verification := 'pending'; new.rejection_reason := null;
    else
      new.verification := old.verification; new.rejection_reason := old.rejection_reason;
    end if;
  end if;
  return new;
end $$;
create trigger listings_guard before insert or update on public.listings for each row execute function public.guard_listing();

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  business_id uuid not null,
  units integer not null check (units > 0),
  start_date date not null,
  end_date date not null,
  status public.booking_status not null default 'requested',
  total_price numeric(12,2) not null,
  payment_status public.payment_status not null default 'unpaid',
  rejection_reason text,
  notes text check (notes is null or char_length(notes) <= 500),
  collected_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (end_date >= start_date)
);
create index bookings_listing_idx on public.bookings (listing_id, status, start_date, end_date);
create index bookings_business_idx on public.bookings (business_id, created_at desc);
grant select on public.bookings to authenticated;
grant all on public.bookings to service_role;
alter table public.bookings enable row level security;
create policy "Parties read bookings" on public.bookings for select to authenticated using (
  business_id = (select auth.uid())
  or listing_id in (select id from public.listings where owner_id = (select auth.uid()))
  or (select public.has_role((select auth.uid()), 'admin')));

grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Read own, booked-with or admin profiles" on public.profiles for select to authenticated using (
  id = (select auth.uid())
  or (select public.has_role((select auth.uid()), 'admin'))
  or id in (select b.business_id from public.bookings b join public.listings l on l.id = b.listing_id where l.owner_id = (select auth.uid())));
create policy "Update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare r text := coalesce(new.raw_user_meta_data->>'role', 'business');
begin
  insert into public.profiles (id, full_name, company_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', ''), 120), left(nullif(new.raw_user_meta_data->>'company_name', ''), 120));
  if r not in ('owner','business') then r := 'business'; end if;
  insert into public.user_roles (user_id, role) values (new.id, r::public.app_role);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.calc_price(pd numeric, pw numeric, pm numeric, days integer)
returns numeric language plpgsql immutable as $$
declare best numeric := null; m int; w int; rem int; c numeric;
begin
  if days <= 0 then return 0; end if;
  for m in 0..ceil(days / 30.0)::int loop
    rem := greatest(days - m * 30, 0);
    for w in 0..ceil(rem / 7.0)::int loop
      c := m * pm + w * pw + greatest(rem - w * 7, 0) * pd;
      if best is null or c < best then best := c; end if;
    end loop;
  end loop;
  return best;
end $$;

create or replace function public.used_units(p_listing uuid, p_start date, p_end date, p_exclude uuid default null)
returns integer language sql stable security definer set search_path = public as $$
  select coalesce(max(u), 0)::int from (
    select d, sum(b.units) as u
    from generate_series(p_start, p_end, interval '1 day') d
    join public.bookings b on b.listing_id = p_listing and b.status in ('approved','active')
      and d::date between b.start_date and b.end_date and (p_exclude is null or b.id <> p_exclude)
    group by d) s
$$;

create or replace function public.sync_booking_statuses() returns void language sql security definer set search_path = public as $$
  update public.bookings set status = 'expired' where status = 'requested' and created_at < now() - interval '3 days';
  update public.bookings set status = 'completed' where status in ('approved','active') and end_date < current_date;
  update public.bookings set status = 'active' where status = 'approved' and start_date <= current_date and end_date >= current_date;
$$;

create or replace function public.request_booking(p_listing uuid, p_units integer, p_start date, p_end date, p_notes text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare l public.listings; free int; days int; bid uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in to request a booking'; end if;
  if not public.has_role(auth.uid(), 'business') then raise exception 'Only business accounts can request bookings'; end if;
  if p_units is null or p_units < 1 or p_units > 100000 then raise exception 'Units must be at least 1'; end if;
  if p_start is null or p_end is null then raise exception 'Choose a start and end date'; end if;
  if p_start < current_date then raise exception 'Start date cannot be in the past'; end if;
  if p_end < p_start then raise exception 'End date must be on or after the start date'; end if;
  days := p_end - p_start + 1;
  if days > 365 then raise exception 'Bookings can be at most 365 days'; end if;
  if p_notes is not null and char_length(p_notes) > 500 then raise exception 'Notes must be 500 characters or fewer'; end if;
  perform public.sync_booking_statuses();
  select * into l from public.listings where id = p_listing for update;
  if not found or l.verification <> 'verified' then raise exception 'Listing not found'; end if;
  if l.availability <> 'open' then raise exception 'This listing is not taking bookings right now'; end if;
  free := l.capacity_units - public.used_units(p_listing, p_start, p_end);
  if p_units > free then raise exception 'Only % units are free for these dates', greatest(free, 0); end if;
  insert into public.bookings (listing_id, business_id, units, start_date, end_date, total_price, notes)
  values (p_listing, auth.uid(), p_units, p_start, p_end, p_units * public.calc_price(l.price_day, l.price_week, l.price_month, days), nullif(trim(p_notes), ''))
  returning id into bid;
  return bid;
end $$;

create or replace function public.respond_booking(p_booking uuid, p_approve boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings; l public.listings; free int;
begin
  perform public.sync_booking_statuses();
  select * into b from public.bookings where id = p_booking;
  if not found then raise exception 'Booking not found'; end if;
  select * into l from public.listings where id = b.listing_id for update;
  if l.owner_id <> auth.uid() then raise exception 'Only the listing owner can respond'; end if;
  if b.status <> 'requested' then raise exception 'This request is already %', b.status; end if;
  if p_approve then
    free := l.capacity_units - public.used_units(b.listing_id, b.start_date, b.end_date, b.id);
    if b.units > free then raise exception 'Not enough free capacity: only % units free for these dates', greatest(free, 0); end if;
    update public.bookings set status = case when start_date <= current_date then 'active'::public.booking_status else 'approved' end,
      responded_at = now() where id = p_booking;
  else
    if p_reason is null or char_length(trim(p_reason)) < 3 or char_length(p_reason) > 500 then
      raise exception 'Give a reason (3 to 500 characters)'; end if;
    update public.bookings set status = 'rejected', rejection_reason = trim(p_reason), responded_at = now() where id = p_booking;
  end if;
end $$;

create or replace function public.cancel_booking(p_booking uuid) returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  perform public.sync_booking_statuses();
  select * into b from public.bookings where id = p_booking;
  if not found or b.business_id <> auth.uid() then raise exception 'Booking not found'; end if;
  if b.status not in ('requested','approved') or b.start_date <= current_date then
    raise exception 'Only requested or approved bookings can be cancelled before they start'; end if;
  update public.bookings set status = 'cancelled' where id = p_booking;
end $$;

create or replace function public.mark_collected(p_booking uuid) returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  perform public.sync_booking_statuses();
  select * into b from public.bookings where id = p_booking;
  if not found or not exists (select 1 from public.listings where id = b.listing_id and owner_id = auth.uid()) then raise exception 'Booking not found'; end if;
  if b.status not in ('active','completed') then raise exception 'Goods can only be marked collected on active or completed bookings'; end if;
  update public.bookings set status = 'completed', collected_at = now() where id = p_booking;
end $$;

create or replace function public.set_payment_status(p_booking uuid, p_status public.payment_status) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.bookings b join public.listings l on l.id = b.listing_id where b.id = p_booking and l.owner_id = auth.uid()) then
    raise exception 'Booking not found'; end if;
  update public.bookings set payment_status = p_status where id = p_booking;
end $$;

create or replace function public.verify_listing(p_listing uuid, p_approve boolean, p_reason text default null) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Admins only'; end if;
  if not p_approve and (p_reason is null or char_length(trim(p_reason)) < 3 or char_length(p_reason) > 500) then
    raise exception 'Give a reason (3 to 500 characters)'; end if;
  update public.listings set verification = case when p_approve then 'verified'::public.listing_verification else 'rejected' end,
    rejection_reason = case when p_approve then null else trim(p_reason) end where id = p_listing;
  if not found then raise exception 'Listing not found'; end if;
end $$;

create or replace function public.search_listings(p_lat double precision, p_lng double precision, p_radius_km double precision,
  p_max_price numeric, p_units integer, p_start date, p_end date)
returns table (id uuid, store_name text, address text, neighbourhood text, lat double precision, lng double precision,
  capacity_units integer, price_day numeric, price_week numeric, price_month numeric, is_demo boolean, distance_km double precision, free_units integer)
language sql stable security definer set search_path = public as $$
  select * from (
    select l.id, l.store_name, l.address, l.neighbourhood, l.lat, l.lng, l.capacity_units, l.price_day, l.price_week, l.price_month, l.is_demo,
      6371 * 2 * asin(sqrt(power(sin(radians(l.lat - p_lat) / 2), 2) + cos(radians(p_lat)) * cos(radians(l.lat)) * power(sin(radians(l.lng - p_lng) / 2), 2))) as distance_km,
      (l.capacity_units - public.used_units(l.id, p_start, p_end))::int as free_units
    from public.listings l
    where l.verification = 'verified' and l.availability = 'open'
      and (p_max_price is null or l.price_day <= p_max_price)
  ) s
  where s.distance_km <= least(greatest(p_radius_km, 0.5), 100) and s.free_units >= greatest(coalesce(p_units, 1), 1)
  order by s.distance_km
  limit 200
$$;

create or replace function public.listing_free_units(p_listing uuid, p_start date, p_end date) returns integer
language sql stable security definer set search_path = public as $$
  select (l.capacity_units - public.used_units(l.id, p_start, p_end))::int from public.listings l
  where l.id = p_listing and l.verification = 'verified'
$$;

create or replace function public.admin_kpis() returns json language plpgsql security definer set search_path = public as $$
declare res json;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Admins only'; end if;
  perform public.sync_booking_statuses();
  select json_build_object(
    'listed', (select count(*) from listings where verification = 'verified'),
    'pending', (select count(*) from listings where verification = 'pending'),
    'active_bookings', (select count(*) from bookings where status = 'active'),
    'active_rate', (select case when count(*) = 0 then 0 else round(100.0 * count(*) filter (where status = 'active') / count(*), 1) end
                    from bookings where status in ('approved','active','completed')),
    'avg_duration', (select coalesce(round(avg(end_date - start_date + 1), 1), 0) from bookings where status in ('approved','active','completed')),
    'utilisation_30d', (select case when cap = 0 then 0 else round(100.0 * used / (cap * 30), 1) end from (
        select (select coalesce(sum(capacity_units), 0) from listings where verification = 'verified') as cap,
          (select coalesce(sum(b.units * greatest(0, least(b.end_date, current_date) - greatest(b.start_date, current_date - 29) + 1)), 0)
             from bookings b where b.status in ('approved','active','completed')) as used) x)
  ) into res;
  return res;
end $$;

revoke execute on function public.request_booking(uuid, integer, date, date, text), public.respond_booking(uuid, boolean, text),
  public.cancel_booking(uuid), public.mark_collected(uuid), public.set_payment_status(uuid, public.payment_status),
  public.verify_listing(uuid, boolean, text), public.admin_kpis(), public.sync_booking_statuses() from public, anon;
grant execute on function public.request_booking(uuid, integer, date, date, text), public.respond_booking(uuid, boolean, text),
  public.cancel_booking(uuid), public.mark_collected(uuid), public.set_payment_status(uuid, public.payment_status),
  public.verify_listing(uuid, boolean, text), public.admin_kpis(), public.sync_booking_statuses() to authenticated, service_role;
grant execute on function public.search_listings(double precision, double precision, double precision, numeric, integer, date, date),
  public.listing_free_units(uuid, date, date), public.calc_price(numeric, numeric, numeric, integer) to anon, authenticated, service_role;