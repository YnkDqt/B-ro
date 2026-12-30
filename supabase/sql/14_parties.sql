-- 14_parties.sql : parties comptées en direct, règles maison, correction rapide de la bande. À coller après 13. Rejouable sans risque.
-- Règles :
--   * une partie en cours est gardée en base : on la retrouve si le téléphone se ferme, et tout le groupe peut la suivre ;
--   * n'importe quel membre peut compter ; « version » empêche deux téléphones de s'écraser ;
--   * à la fin, la partie devient un résultat ordinaire (mêmes confirmations, même Elo) ;
--   * sans nouvelle depuis 7 jours, elle est abandonnée.

create table if not exists public.parties (
  id          uuid primary key default gen_random_uuid(),
  groupe_id   uuid not null references public.groupes (id) on delete cascade,
  statut      text not null default 'en_cours' check (statut in ('en_cours', 'finie', 'abandonnee')),
  etat        jsonb not null check (jsonb_typeof(etat) = 'object' and pg_column_size(etat) < 100000),
  version     int not null default 1,
  cree_par    uuid references auth.users (id) on delete set null,
  cree_le     timestamptz not null default now(),
  maj_le      timestamptz not null default now(),
  resultat_id uuid references public.resultats (id) on delete set null
);
create index if not exists parties_groupe on public.parties (groupe_id) where statut = 'en_cours';
alter table public.parties enable row level security;
drop policy if exists parties_lecture on public.parties;
create policy parties_lecture on public.parties for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.parties from anon, public, authenticated;
grant select on public.parties to authenticated;

create or replace function public.ouvrir_partie(p_groupe uuid, p_etat jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  perform 1 from public.groupes where id = p_groupe for update;
  update public.parties set statut = 'abandonnee'
    where groupe_id = p_groupe and statut = 'en_cours' and maj_le < now() - interval '7 days';
  if (select count(*) from public.parties where groupe_id = p_groupe and statut = 'en_cours') >= 20 then
    raise exception 'trop_de_parties';
  end if;
  insert into public.parties (groupe_id, etat, cree_par) values (p_groupe, p_etat, auth.uid()) returning id into v_id;
  return v_id;
end;
$$;

-- Enregistre l'état si personne d'autre ne l'a changé entre-temps. Renvoie la nouvelle version.
create or replace function public.enregistrer_partie(p_partie uuid, p_version int, p_etat jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare v_version int;
begin
  update public.parties set etat = p_etat, version = version + 1, maj_le = now()
    where id = p_partie and statut = 'en_cours' and version = p_version and public.est_membre(groupe_id)
    returning version into v_version;
  if v_version is null then raise exception 'partie_modifiee'; end if;
  return v_version;
end;
$$;

-- Transforme la partie en résultat. Rejouée après une coupure réseau, elle renvoie le résultat déjà créé.
create or replace function public.conclure_partie(p_partie uuid, p_discipline uuid, p_camps jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare p public.parties;
begin
  select * into p from public.parties where id = p_partie for update;
  if not found or not public.est_membre(p.groupe_id) then raise exception 'pas_membre'; end if;
  if p.statut = 'finie' then return p.resultat_id; end if;
  if p.statut <> 'en_cours' then raise exception 'partie_modifiee'; end if;
  p.resultat_id := public.saisir_resultat(p.groupe_id, p_discipline, p_camps);
  update public.parties set statut = 'finie', resultat_id = p.resultat_id, maj_le = now() where id = p_partie;
  return p.resultat_id;
end;
$$;

create or replace function public.abandonner_partie(p_partie uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.parties set statut = 'abandonnee', maj_le = now()
    where id = p_partie and statut = 'en_cours' and public.est_membre(groupe_id);
  if not found then raise exception 'partie_modifiee'; end if;
end;
$$;

revoke execute on function public.ouvrir_partie(uuid, jsonb), public.enregistrer_partie(uuid, int, jsonb),
  public.conclure_partie(uuid, uuid, jsonb), public.abandonner_partie(uuid) from public, anon;
grant execute on function public.ouvrir_partie(uuid, jsonb), public.enregistrer_partie(uuid, int, jsonb),
  public.conclure_partie(uuid, uuid, jsonb), public.abandonner_partie(uuid) to authenticated;

-- ---------- Jeux : règles maison, et jeu connu de l'app même s'il est renommé ----------
alter table public.disciplines add column if not exists regles text;
alter table public.disciplines add column if not exists modele text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'disciplines_jeux') then
    alter table public.disciplines add constraint disciplines_jeux check (
      (regles is null or char_length(regles) between 1 and 2000) and (modele is null or char_length(modele) between 1 and 40));
  end if;
end $$;
grant insert (modele, archivee) on public.disciplines to authenticated;
grant update (regles, modele) on public.disciplines to authenticated;

-- ---------- La bande : se tromper sans conséquence ----------
-- Remet un pote retiré par erreur.
create or replace function public.remettre_pote(p_joueur uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.joueurs set retire = false
    where id = p_joueur and invite and user_id is null and public.est_membre(groupe_id);
  if not found then raise exception 'pote_avec_compte'; end if;
end;
$$;
revoke execute on function public.remettre_pote(uuid) from public, anon;
grant execute on function public.remettre_pote(uuid) to authenticated;

-- Réécrire le nom d'un pote retiré le fait revenir, avec son historique.
create or replace function public.ajouter_potes(p_groupe uuid, p_noms text[])
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_nom text;
  v_nb int := 0;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  perform 1 from public.groupes where id = p_groupe for update;
  foreach v_nom in array coalesce(p_noms, '{}') loop
    v_nom := btrim(regexp_replace(coalesce(v_nom, ''), '\s+', ' ', 'g'));
    continue when char_length(v_nom) not between 1 and 24;
    continue when exists (select 1 from public.v_joueurs j where j.groupe_id = p_groupe and j.actif and lower(j.nom) = lower(v_nom));
    update public.joueurs set retire = false, nom = v_nom where id = (
      select id from public.joueurs where groupe_id = p_groupe and invite and user_id is null and retire and lower(nom) = lower(v_nom)
      order by cree_le desc limit 1);
    if not found then
      if (select count(*) from public.joueurs where groupe_id = p_groupe) >= 100 then raise exception 'trop_de_joueurs'; end if;
      insert into public.joueurs (groupe_id, nom, invite) values (p_groupe, v_nom, true);
    end if;
    v_nb := v_nb + 1;
  end loop;
  return v_nb;
end;
$$;

insert into public.migrations_appliquees (fichier) values ('14_parties.sql')
  on conflict (fichier) do update set applique_le = now();
