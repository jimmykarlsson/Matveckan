-- Klistra in allt i Supabase > SQL Editor och kör en gång. Familjekoden visas i resultatet.
create table if not exists public.familj (
  kod text primary key default replace(gen_random_uuid()::text, '-', ''),
  skapad timestamptz not null default now()
);
create table if not exists public.rader (
  kod text not null references public.familj(kod) on delete cascade,
  nyckel text not null check (length(nyckel) <= 120),
  varde jsonb check (length(varde::text) <= 4000),
  andrad timestamptz not null default now(),
  primary key (kod, nyckel)
);
-- Ingen kommer åt tabellerna direkt. Allt går via funktionerna nedan, som kräver koden.
alter table public.familj enable row level security;
alter table public.rader enable row level security;
revoke all on public.familj, public.rader from anon, authenticated;

create or replace function public.hamta(p_kod text)
returns table (nyckel text, varde jsonb)
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.familj f where f.kod = p_kod) then raise exception 'okänd kod'; end if;
  return query select r.nyckel, r.varde from public.rader r where r.kod = p_kod;
end $$;

create or replace function public.spara(p_kod text, p_nyckel text, p_varde jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.familj f where f.kod = p_kod) then raise exception 'okänd kod'; end if;
  insert into public.rader (kod, nyckel, varde) values (p_kod, p_nyckel, p_varde)
  on conflict (kod, nyckel) do update set varde = excluded.varde, andrad = now();
  delete from public.rader r where r.kod = p_kod and r.andrad < now() - interval '120 days' and r.nyckel <> 'inst';
end $$;

revoke execute on function public.hamta(text), public.spara(text, text, jsonb) from public;
grant execute on function public.hamta(text), public.spara(text, text, jsonb) to anon;

insert into public.familj (kod) select replace(gen_random_uuid()::text, '-', '') where not exists (select 1 from public.familj);
select kod as familjekod from public.familj;
