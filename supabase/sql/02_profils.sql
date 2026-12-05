-- 02_profils.sql : profil minimal (pseudo, avatar facultatif), créé automatiquement à l'arrivée d'un compte.
-- À coller après 01. Rejouable sans risque.
-- Visibilité : chacun ne voit que son profil pour l'instant. La lecture par les membres
-- d'un même groupe arrive avec les groupes (S3), par appartenance au groupe.

create table if not exists public.profils (
  id            uuid primary key references auth.users (id) on delete cascade,
  pseudo        text check (pseudo is null or (char_length(pseudo) between 2 and 24 and pseudo = btrim(pseudo))),
  avatar_chemin text,
  cree_le       timestamptz not null default now(),
  maj_le        timestamptz not null default now()
);

alter table public.profils enable row level security;

drop policy if exists profils_lecture_soi on public.profils;
create policy profils_lecture_soi on public.profils
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists profils_maj_soi on public.profils;
create policy profils_maj_soi on public.profils
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Pas d'insertion ni de suppression par l'app : création par le déclencheur, suppression avec le compte.
revoke all on public.profils from anon, public;
revoke insert, delete, truncate on public.profils from authenticated;
grant select on public.profils to authenticated;
revoke update on public.profils from authenticated;
grant update (pseudo, avatar_chemin) on public.profils to authenticated;

-- Date de mise à jour tenue par la base.
create or replace function public.profils_maj_le()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.maj_le := now();
  return new;
end;
$$;

drop trigger if exists profils_maj_le on public.profils;
create trigger profils_maj_le before update on public.profils
  for each row execute function public.profils_maj_le();

-- Création du profil (pseudo vide : l'app le demande à la première connexion).
create or replace function public.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profils (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.creer_profil() from public, anon, authenticated;
revoke execute on function public.profils_maj_le() from public, anon, authenticated;

drop trigger if exists creer_profil on auth.users;
create trigger creer_profil after insert on auth.users
  for each row execute function public.creer_profil();

-- Comptes créés avant ce fichier (ex. ton propre compte invité).
insert into public.profils (id) select id from auth.users on conflict (id) do nothing;

insert into public.migrations_appliquees (fichier) values ('02_profils.sql')
  on conflict (fichier) do update set applique_le = now();
