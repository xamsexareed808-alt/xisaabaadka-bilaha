create schema if not exists app;
revoke all on schema app from public, anon;
grant usage on schema app to authenticated, service_role;

create table public.qaybo (
  id smallint primary key,
  magac text not null check (length(magac) between 1 and 80 and magac !~ '[<>&"]'),
  updated_at timestamptz not null default now()
);

create table public.xubno (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  magac text not null default '' check (length(magac) <= 80),
  doorka text not null check (doorka in ('milkiile','qasnaji')),
  qayb_id smallint references public.qaybo(id),
  wax_qori boolean not null default false,
  created_at timestamptz not null default now(),
  check ((doorka = 'milkiile') = (qayb_id is null))
);
create unique index xubno_hal_milkiile on public.xubno (doorka) where doorka = 'milkiile';
create index xubno_qayb on public.xubno (qayb_id);

create table public.fasallo (
  qayb_id smallint not null references public.qaybo(id),
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,12}$'),
  ar text not null default '' check (length(ar) <= 80 and ar !~ '[<>&"]'),
  so text not null check (length(so) between 1 and 80 and so !~ '[<>&"]'),
  heer text not null default '' check (length(heer) <= 40 and heer !~ '[<>&"]'),
  primary key (qayb_id, id)
);

create table public.biilal (
  qayb_id smallint not null,
  bil text not null check (bil ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  fasal_id text not null,
  ardayda integer not null default 0 check (ardayda >= 0),
  wadarta numeric(12,2) not null check (wadarta >= 0),
  bixiyay numeric(12,2) not null check (bixiyay >= 0),
  discount numeric(12,2) check (discount >= 0),
  haraaga numeric(12,2) generated always as (wadarta - bixiyay - coalesce(discount,0)) stored,
  balance numeric(12,2),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  primary key (qayb_id, bil, fasal_id),
  foreign key (qayb_id, fasal_id) references public.fasallo(qayb_id, id)
);
create index biilal_fasal on public.biilal (qayb_id, fasal_id);

create function app.afar(a numeric[]) returns boolean language sql immutable set search_path = '' as
$$ select a is not null and pg_catalog.array_ndims(a) = 1 and pg_catalog.array_length(a,1) = 4 and pg_catalog.array_position(a, null) is null $$;

create table public.xisaabxidh (
  qayb_id smallint not null references public.qaybo(id),
  bil text not null check (bil ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  lambar text not null default '' check (length(lambar) <= 60),
  qasnaji text not null default '' check (length(qasnaji) <= 80),
  hore numeric[] not null default '{0,0,0,0}' check (app.afar(hore)),
  fee_full numeric[] not null default '{0,0,0,0}' check (app.afar(fee_full)),
  fee_qayb numeric[] not null default '{0,0,0,0}' check (app.afar(fee_qayb)),
  disc_full numeric[] not null default '{0,0,0,0}' check (app.afar(disc_full)),
  disc_qayb numeric[] not null default '{0,0,0,0}' check (app.afar(disc_qayb)),
  baajin_inv numeric[] not null default '{0,0,0,0}' check (app.afar(baajin_inv)),
  baajin_pay numeric[] not null default '{0,0,0,0}' check (app.afar(baajin_pay)),
  mushahar numeric[] not null default '{0,0,0,0}' check (app.afar(mushahar)),
  kharash numeric[] not null default '{0,0,0,0}' check (app.afar(kharash)),
  bas numeric[] not null default '{0,0,0,0}' check (app.afar(bas)),
  beddel numeric[] not null default '{0,0,0,0}' check (app.afar(beddel)),
  shahaado numeric[] not null default '{0,0,0,0}' check (app.afar(shahaado)),
  deebaaji numeric[] not null default '{0,0,0,0}' check (app.afar(deebaaji)),
  la_filayay numeric(12,2) not null default 0,
  aan_bixin numeric(12,2) not null default 0,
  via_deebaaji numeric(12,2) not null default 0,
  bangi numeric(12,2) not null default 0,
  la_tiriyay numeric(12,2) not null default 0,
  sharaxaad text not null default '' check (length(sharaxaad) <= 2000),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  primary key (qayb_id, bil)
);

-- Koodhka hal-mar ee milkiilaha (hash oo keliya). RLS bilaa policy: cidna ma akhrin karto.
create table app.dejin (code_hash text primary key);
alter table app.dejin enable row level security;

create function app.milkiile() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.xubno where user_id = (select auth.uid()) and doorka = 'milkiile') $$;
create function app.akhrin_kara(q smallint) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.xubno where user_id = (select auth.uid()) and (doorka = 'milkiile' or qayb_id = q)) $$;
create function app.qori_kara(q smallint) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.xubno where user_id = (select auth.uid()) and (doorka = 'milkiile' or (qayb_id = q and wax_qori))) $$;
grant execute on function app.afar(numeric[]) to authenticated, service_role;
revoke execute on function app.milkiile(), app.akhrin_kara(smallint), app.qori_kara(smallint) from public, anon;
grant execute on function app.milkiile(), app.akhrin_kara(smallint), app.qori_kara(smallint) to authenticated, service_role;

create function app.calaamadee() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
create trigger t_biilal before insert or update on public.biilal for each row execute function app.calaamadee();
create trigger t_xx before insert or update on public.xisaabxidh for each row execute function app.calaamadee();

alter table public.qaybo enable row level security;
alter table public.xubno enable row level security;
alter table public.fasallo enable row level security;
alter table public.biilal enable row level security;
alter table public.xisaabxidh enable row level security;

revoke all on public.qaybo, public.xubno, public.fasallo, public.biilal, public.xisaabxidh from anon, authenticated;
grant select, update (magac) on public.qaybo to authenticated;
grant select, update (magac, wax_qori) on public.xubno to authenticated;
grant select, insert, update, delete on public.fasallo, public.biilal, public.xisaabxidh to authenticated;
grant all on public.qaybo, public.xubno, public.fasallo, public.biilal, public.xisaabxidh to service_role;

create policy akhri on public.qaybo for select to authenticated using (app.akhrin_kara(id));
create policy beddel on public.qaybo for update to authenticated using (app.milkiile()) with check (app.milkiile());
create policy akhri on public.xubno for select to authenticated using (user_id = (select auth.uid()) or app.milkiile());
create policy beddel on public.xubno for update to authenticated using (app.milkiile()) with check (app.milkiile());

create policy akhri on public.fasallo for select to authenticated using (app.akhrin_kara(qayb_id));
create policy ku_dar on public.fasallo for insert to authenticated with check (app.qori_kara(qayb_id));
create policy beddel on public.fasallo for update to authenticated using (app.qori_kara(qayb_id)) with check (app.qori_kara(qayb_id));
create policy tir on public.fasallo for delete to authenticated using (app.qori_kara(qayb_id));
create policy akhri on public.biilal for select to authenticated using (app.akhrin_kara(qayb_id));
create policy ku_dar on public.biilal for insert to authenticated with check (app.qori_kara(qayb_id));
create policy beddel on public.biilal for update to authenticated using (app.qori_kara(qayb_id)) with check (app.qori_kara(qayb_id));
create policy tir on public.biilal for delete to authenticated using (app.qori_kara(qayb_id));
create policy akhri on public.xisaabxidh for select to authenticated using (app.akhrin_kara(qayb_id));
create policy ku_dar on public.xisaabxidh for insert to authenticated with check (app.qori_kara(qayb_id));
create policy beddel on public.xisaabxidh for update to authenticated using (app.qori_kara(qayb_id)) with check (app.qori_kara(qayb_id));
create policy tir on public.xisaabxidh for delete to authenticated using (app.qori_kara(qayb_id));

-- Biilasha bil dhan hal mar ku kaydi (dhammaan ama waxba). RLS ayaa go'aamisa cidda qori karta.
create function public.kaydi_biilal(p_qayb smallint, p_bil text, p_rows jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  if not app.qori_kara(p_qayb) then raise exception 'Fasax uma lihid inaad qaybtan wax ku qorto' using errcode = '42501'; end if;
  delete from public.biilal b where b.qayb_id = p_qayb and b.bil = p_bil;
  insert into public.biilal (qayb_id, bil, fasal_id, ardayda, wadarta, bixiyay, discount, balance)
  select p_qayb, p_bil, r.fasal_id, coalesce(r.ardayda,0), r.wadarta, r.bixiyay, r.discount, r.balance
  from jsonb_to_recordset(p_rows) as r(fasal_id text, ardayda integer, wadarta numeric, bixiyay numeric, discount numeric, balance numeric);
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.kaydi_biilal(smallint, text, jsonb) from public, anon;
grant execute on function public.kaydi_biilal(smallint, text, jsonb) to authenticated;

-- Kuwan waxaa wici kara edge function-ka oo keliya (service_role).
create function public.dejin_hubi(p_hash text) returns boolean language sql security definer set search_path = '' as
$$ select exists (select 1 from app.dejin where code_hash = p_hash) and not exists (select 1 from public.xubno where doorka = 'milkiile') $$;
create function public.dejin_dhammee(p_hash text, p_user uuid, p_email text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.xubno where doorka = 'milkiile') then return false; end if;
  delete from app.dejin where code_hash = p_hash;
  if not found then return false; end if;
  insert into public.xubno (user_id, email, doorka) values (p_user, p_email, 'milkiile');
  return true;
end $$;
create function public.user_email_ka(p_email text) returns uuid language sql security definer set search_path = '' as
$$ select id from auth.users where lower(email) = lower(p_email) limit 1 $$;
revoke execute on function public.dejin_hubi(text), public.dejin_dhammee(text,uuid,text), public.user_email_ka(text) from public, anon, authenticated;
grant execute on function public.dejin_hubi(text), public.dejin_dhammee(text,uuid,text), public.user_email_ka(text) to service_role;

insert into public.qaybo (id, magac) values (1, 'Ma''ahad al-Sunna'), (2, 'Ma''ahad al-Sunna · Gelinka Dambe');
