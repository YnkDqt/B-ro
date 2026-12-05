-- 07_soirees_compte.sql : soirées (résultats regroupés et bilan) et suppression de compte. À coller après 06.
-- Rejouable sans risque.

-- ---------- Clés étrangères : vérifiées en fin d'instruction (permet de supprimer un groupe entier) ----------
do $$
declare c record;
begin
  for c in select * from (values
    ('resultats', 'resultats_discipline_id_fkey', 'discipline_id', 'disciplines'),
    ('camp_joueurs', 'camp_joueurs_joueur_id_fkey', 'joueur_id', 'joueurs'),
    ('performances', 'performances_discipline_id_fkey', 'discipline_id', 'disciplines'),
    ('performances', 'performances_joueur_id_fkey', 'joueur_id', 'joueurs')) as t (tab, nom, col, ref)
  loop
    execute format('alter table public.%I drop constraint if exists %I', c.tab, c.nom);
    execute format('alter table public.%I add constraint %I foreign key (%I) references public.%I (id)', c.tab, c.nom, c.col, c.ref);
  end loop;
end $$;

-- ---------- Soirées ----------
create table if not exists public.soirees (
  id          uuid primary key default gen_random_uuid(),
  groupe_id   uuid not null references public.groupes (id) on delete cascade,
  nom         text not null check (char_length(nom) between 2 and 40),
  debut       timestamptz not null default now(),
  fin         timestamptz,
  ouverte_par uuid references auth.users (id) on delete set null
);
create unique index if not exists soirees_une_ouverte on public.soirees (groupe_id) where fin is null;

alter table public.resultats add column if not exists soiree_id uuid references public.soirees (id) on delete set null;
alter table public.performances add column if not exists soiree_id uuid references public.soirees (id) on delete set null;

alter table public.soirees enable row level security;
drop policy if exists soirees_lecture on public.soirees;
create policy soirees_lecture on public.soirees for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.soirees from anon, public, authenticated;
grant select on public.soirees to authenticated;

-- Tout résultat ou performance saisi pendant une soirée ouverte lui est rattaché.
create or replace function public.rattacher_soiree()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select id into new.soiree_id from public.soirees where groupe_id = new.groupe_id and fin is null;
  return new;
end;
$$;
revoke execute on function public.rattacher_soiree() from public, anon, authenticated;
drop trigger if exists rattacher_soiree on public.resultats;
create trigger rattacher_soiree before insert on public.resultats for each row execute function public.rattacher_soiree();
drop trigger if exists rattacher_soiree on public.performances;
create trigger rattacher_soiree before insert on public.performances for each row execute function public.rattacher_soiree();

create or replace function public.ouvrir_soiree(p_groupe uuid, p_nom text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  select id into v_id from public.soirees where groupe_id = p_groupe and fin is null;
  if v_id is not null then return v_id; end if;
  insert into public.soirees (groupe_id, nom, ouverte_par)
    values (p_groupe, coalesce(nullif(btrim(p_nom), ''), 'Soirée du ' || to_char(now() at time zone 'Europe/Paris', 'DD/MM')), auth.uid())
    returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.fermer_soiree(p_soiree uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.soirees set fin = now() where id = p_soiree and fin is null and public.est_membre(groupe_id);
  if not found then raise exception 'soiree_introuvable'; end if;
end;
$$;

revoke execute on function public.ouvrir_soiree(uuid, text), public.fermer_soiree(uuid) from public, anon;
grant execute on function public.ouvrir_soiree(uuid, text), public.fermer_soiree(uuid) to authenticated;

-- Bilan : par joueur, matchs confirmés, victoires (variation positive) et somme des variations Elo de la soirée.
create or replace view public.v_bilan_soiree with (security_invoker = on) as
  select r.soiree_id, v.groupe_id, v.joueur_id, j.nom,
         count(*)::int as matchs, count(*) filter (where v.delta > 0)::int as victoires, sum(v.delta) as total
  from public.elo_variations v
  join public.resultats r on r.id = v.resultat_id
  join public.v_joueurs j on j.id = v.joueur_id
  where r.soiree_id is not null
  group by r.soiree_id, v.groupe_id, v.joueur_id, j.nom;
revoke all on public.v_bilan_soiree from anon, public;
grant select on public.v_bilan_soiree to authenticated;

-- ---------- Suppression de compte ----------
-- L'app efface d'abord les preuves envoyées par la personne (API Storage), puis appelle cette fonction.
-- Groupes dont elle est propriétaire : transmis au membre actif le plus ancien, ou supprimés s'il n'y en a pas.
-- Ses joueurs restent dans l'historique sous le nom « Ancien membre ».
create or replace function public.supprimer_mon_compte()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  g record;
  v_succ uuid;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  for g in select groupe_id from public.membres where user_id = v_uid and role = 'proprietaire' loop
    select user_id into v_succ from public.membres
      where groupe_id = g.groupe_id and user_id <> v_uid and statut = 'actif' order by rejoint_le limit 1;
    if v_succ is null then
      delete from public.groupes where id = g.groupe_id;
    else
      update public.membres set role = 'proprietaire' where groupe_id = g.groupe_id and user_id = v_succ;
    end if;
  end loop;
  update public.performances set preuve_chemin = null, preuve_par = null where preuve_par = v_uid;
  update public.joueurs set nom = 'Ancien membre' where user_id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;
revoke execute on function public.supprimer_mon_compte() from public, anon;
grant execute on function public.supprimer_mon_compte() to authenticated;

insert into public.migrations_appliquees (fichier) values ('07_soirees_compte.sql')
  on conflict (fichier) do update set applique_le = now();
