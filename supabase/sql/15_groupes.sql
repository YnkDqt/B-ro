-- 15_groupes.sql : archiver un groupe, repartir avec les mêmes potes, retirer pour de bon ce qui n'a jamais servi.
-- À coller après 14. Rejouable sans risque.
-- Règles (30/12/2026) :
--   * un groupe archivé reste lisible, mais plus rien ne s'y ajoute ; la personne qui l'a créé peut le remettre ;
--   * une nouvelle édition reprend les membres, les potes, les couleurs, les jeux et les records, sans les scores ;
--   * un jeu ou un record jamais utilisé s'efface ; s'il a servi, il est rangé et son historique reste.

alter table public.groupes add column if not exists archive_le timestamptz;
alter table public.groupes add column if not exists suite_de uuid references public.groupes (id) on delete set null;
-- Noms des idées de records (écrites dans l'app) que le groupe ne veut plus voir.
alter table public.groupes add column if not exists idees_cachees text[] not null default '{}';

-- ---------- Archiver ----------
create or replace function public.archiver_groupe(p_groupe uuid, p_archive boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.groupes g set archive_le = case when p_archive then coalesce(g.archive_le, now()) end
    where g.id = p_groupe and exists (
      select 1 from public.membres m where m.groupe_id = g.id and m.user_id = (select auth.uid()) and m.role = 'proprietaire' and m.statut = 'actif');
  if not found then raise exception 'pas_proprietaire'; end if;
end;
$$;

create or replace function public.refuser_si_archive()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.groupes where id = new.groupe_id and archive_le is not null) then raise exception 'groupe_archive'; end if;
  return new;
end;
$$;
do $$
declare t text;
begin
  foreach t in array array['joueurs', 'invitations', 'disciplines', 'resultats', 'performances', 'soirees', 'paris', 'mises', 'defis', 'objectifs', 'parties'] loop
    execute format('drop trigger if exists aa_groupe_archive on public.%I', t);
    execute format('create trigger aa_groupe_archive before insert on public.%I for each row execute function public.refuser_si_archive()', t);
  end loop;
end $$;

-- ---------- Nouvelle édition ----------
create or replace function public.refaire_groupe(p_groupe uuid, p_nom text, p_archiver boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_nouveau uuid;
begin
  if not exists (select 1 from public.membres where groupe_id = p_groupe and user_id = v_uid and role = 'proprietaire' and statut = 'actif')
  then raise exception 'pas_proprietaire'; end if;
  insert into public.groupes (nom, cree_par, suite_de) values (btrim(p_nom), v_uid, p_groupe) returning id into v_nouveau;
  insert into public.membres (groupe_id, user_id, role)
    select v_nouveau, user_id, role from public.membres where groupe_id = p_groupe and statut = 'actif';
  insert into public.joueurs (groupe_id, user_id, nom, invite, couleur)
    select v_nouveau, j.user_id, j.nom, j.invite, j.couleur
    from public.joueurs j join public.v_joueurs v on v.id = j.id
    where j.groupe_id = p_groupe and v.actif order by j.cree_le, j.id;
  -- Les jeux de départ laissent la place à ceux du groupe.
  delete from public.disciplines where groupe_id = v_nouveau;
  insert into public.disciplines (groupe_id, nom, score_victoire, mode, unite, sens, categorie, suffixe, regles, modele)
    select v_nouveau, nom, score_victoire, mode, unite, sens, categorie, suffixe, regles, modele
    from public.disciplines where groupe_id = p_groupe and not archivee;
  update public.groupes set idees_cachees = (select idees_cachees from public.groupes where id = p_groupe) where id = v_nouveau;
  if p_archiver then perform public.archiver_groupe(p_groupe, true); end if;
  update public.profils set groupe_courant = v_nouveau where id = v_uid;
  return v_nouveau;
end;
$$;

-- ---------- Jeux et records dont on ne veut plus ----------
create or replace function public.cacher_idee(p_groupe uuid, p_nom text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if char_length(btrim(coalesce(p_nom, ''))) not between 2 and 30 then raise exception 'nom_invalide'; end if;
  update public.groupes set idees_cachees = idees_cachees || btrim(p_nom)
    where id = p_groupe and not btrim(p_nom) = any (idees_cachees) and cardinality(idees_cachees) < 100;
end;
$$;

create or replace function public.montrer_idees(p_groupe uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  update public.groupes set idees_cachees = '{}' where id = p_groupe;
end;
$$;

-- Renvoie vrai si la discipline est effacée, faux si elle est seulement rangée (elle a déjà servi).
create or replace function public.retirer_discipline(p_discipline uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare d public.disciplines;
begin
  select * into d from public.disciplines where id = p_discipline;
  if not found or not public.est_membre(d.groupe_id) then raise exception 'pas_membre'; end if;
  begin
    delete from public.disciplines where id = d.id;
  exception when foreign_key_violation then
    update public.disciplines set archivee = true where id = d.id;
    return false;
  end;
  if d.mode = 'performance' then perform public.cacher_idee(d.groupe_id, d.nom); end if;
  return true;
end;
$$;

-- Ce qui était déjà rangé sans avoir jamais servi disparaît.
do $$
declare d record;
begin
  for d in select id, groupe_id, nom, mode from public.disciplines where archivee loop
    begin
      delete from public.disciplines where id = d.id;
      if d.mode = 'performance' then
        update public.groupes set idees_cachees = idees_cachees || d.nom where id = d.groupe_id and not d.nom = any (idees_cachees);
      end if;
    exception when foreign_key_violation then null;
    end;
  end loop;
end $$;

revoke execute on function public.refuser_si_archive() from public, anon, authenticated;
revoke execute on function public.archiver_groupe(uuid, boolean), public.refaire_groupe(uuid, text, boolean), public.cacher_idee(uuid, text),
  public.montrer_idees(uuid), public.retirer_discipline(uuid) from public, anon;
grant execute on function public.archiver_groupe(uuid, boolean), public.refaire_groupe(uuid, text, boolean), public.cacher_idee(uuid, text),
  public.montrer_idees(uuid), public.retirer_discipline(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('15_groupes.sql')
  on conflict (fichier) do update set applique_le = now();
