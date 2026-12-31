-- 17_bande.sql : défi à toute la bande, retour d'un inscrit, objectifs repris d'une édition à l'autre, courbes, mots
-- d'encouragement, fléchettes en solo, rappel mensuel. À coller après 16. Rejouable sans risque.
-- Règles (demande de Ynk, 31/12/2026) :
--   * défier toute la bande = un défi par personne, lancés ensemble (même auteur, même instant) ; chacun répond pour soi ;
--   * qui est parti de lui-même revient avec un lien ; qui a été retiré revient si le propriétaire le remet ;
--   * un mot sur un objectif partagé se lit dans le groupe où il a été écrit ;
--   * les entraînements aux fléchettes sont perso : personne d'autre ne les voit.

-- ---------- Défier toute la bande ----------
create or replace function public.lancer_defi_bande(p_groupe uuid, p_discipline uuid, p_limite timestamptz,
  p_valeur numeric default null, p_gage text default null)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_moi uuid := public.mon_joueur(p_groupe);
  j record;
  v_nb int := 0;
begin
  if v_moi is null then raise exception 'pas_membre'; end if;
  for j in select id from public.v_joueurs where groupe_id = p_groupe and actif and id <> v_moi order by id loop
    perform public.lancer_defi(p_groupe, p_discipline, j.id, p_limite, p_valeur, null, p_gage);
    v_nb := v_nb + 1;
  end loop;
  if v_nb = 0 then raise exception 'cible_invalide'; end if;
  return v_nb;
end;
$$;

-- Retire d'un coup ce qui n'est pas encore joué. p_defi : n'importe lequel des défis lancés ensemble.
create or replace function public.annuler_defi_bande(p_defi uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  d public.defis;
  x record;
begin
  select * into d from public.defis where id = p_defi;
  if not found or public.mon_joueur(d.groupe_id) is distinct from d.auteur_id then raise exception 'annulation_defi_refusee'; end if;
  for x in select id from public.defis where groupe_id = d.groupe_id and auteur_id = d.auteur_id and cree_le = d.cree_le loop
    if public.etat_defi(x.id) in ('propose', 'en_cours') then perform public.annuler_defi(x.id); end if;
  end loop;
end;
$$;

-- ---------- Revenir dans un groupe ----------
alter table public.membres add column if not exists parti_seul boolean not null default false;

create or replace function public.quitter_groupe(p_groupe uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if public.est_proprietaire(p_groupe) then raise exception 'proprietaire_reste'; end if;
  update public.membres set statut = 'retire', retire_le = now(), parti_seul = true where groupe_id = p_groupe and user_id = auth.uid();
  update public.profils set groupe_courant = null where id = auth.uid() and groupe_courant = p_groupe;
end;
$$;

-- Le propriétaire remet quelqu'un qu'il avait retiré : mêmes couleur, matchs et records. Qui est parti seul revient par un lien.
create or replace function public.reintegrer_membre(p_groupe uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_proprietaire(p_groupe) then raise exception 'pas_proprietaire'; end if;
  if exists (select 1 from public.groupes where id = p_groupe and archive_le is not null) then raise exception 'groupe_archive'; end if;
  update public.membres set statut = 'actif', retire_le = null
    where groupe_id = p_groupe and user_id = p_user and statut = 'retire' and not parti_seul;
  if not found then raise exception 'retour_refuse'; end if;
  perform public.notifier(array[p_user], 'Te revoilà', 'Tu es de retour dans ' || (select nom from public.groupes where id = p_groupe) || '.', auth.uid());
end;
$$;

create or replace function public.rejoindre_groupe(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.invitations;
  v_statut text;
  v_pseudo text;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  select * into v_inv from public.invitations where code = upper(btrim(p_code)) for update;
  if not found then raise exception 'invitation_inconnue'; end if;
  if v_inv.expire_le < now() or v_inv.utilisations >= v_inv.utilisations_max then raise exception 'invitation_expiree'; end if;

  select statut into v_statut from public.membres where groupe_id = v_inv.groupe_id and user_id = v_uid;
  -- Parti de lui-même : il revient avec son historique. Retiré par le propriétaire : c'est à lui de le remettre.
  if v_statut = 'retire' then
    update public.membres set statut = 'actif', retire_le = null, parti_seul = false
      where groupe_id = v_inv.groupe_id and user_id = v_uid and parti_seul;
    if not found then raise exception 'membre_retire'; end if;
    update public.invitations set utilisations = utilisations + 1 where code = v_inv.code;
  end if;
  if v_statut is null then
    select pseudo into v_pseudo from public.profils where id = v_uid;
    insert into public.membres (groupe_id, user_id) values (v_inv.groupe_id, v_uid);
    -- Lien au nom d'un pote : son joueur devient le mien, avec tout ce qu'il a déjà joué.
    if v_inv.joueur_id is not null then
      update public.joueurs set user_id = v_uid, invite = false, nom = coalesce(v_pseudo, nom)
        where id = v_inv.joueur_id and invite and user_id is null and not retire
          and not exists (select 1 from public.joueurs d where d.groupe_id = v_inv.groupe_id and d.user_id = v_uid);
    end if;
    insert into public.joueurs (groupe_id, user_id, nom) values (v_inv.groupe_id, v_uid, coalesce(v_pseudo, 'Joueur'))
      on conflict (groupe_id, user_id) do nothing;
    update public.invitations set utilisations = utilisations + 1 where code = v_inv.code;
  end if;
  update public.profils set groupe_courant = v_inv.groupe_id where id = v_uid;
  return v_inv.groupe_id;
end;
$$;

-- ---------- Nouvelle édition : les objectifs à points suivent, si on le demande ----------
drop function if exists public.refaire_groupe(uuid, text, boolean);
create or replace function public.refaire_groupe(p_groupe uuid, p_nom text, p_archiver boolean, p_objectifs boolean default false)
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
  if p_objectifs then
    insert into public.objectifs (groupe_id, discipline_id, seuil, points, propose_par, accepte_par, accepte_le)
      select v_nouveau, n.id, o.seuil, o.points, o.propose_par, v_uid, now()
      from public.objectifs o join public.disciplines d on d.id = o.discipline_id
      join public.disciplines n on n.groupe_id = v_nouveau and n.nom = d.nom and n.mode = d.mode
      where o.groupe_id = p_groupe and o.accepte_le is not null and o.retire_le is null;
  end if;
  update public.groupes set idees_cachees = (select idees_cachees from public.groupes where id = p_groupe) where id = v_nouveau;
  if p_archiver then perform public.archiver_groupe(p_groupe, true); end if;
  update public.profils set groupe_courant = v_nouveau where id = v_uid;
  return v_nouveau;
end;
$$;

-- ---------- Courbe d'un objectif ----------
-- Les étapes de l'avancement : marques qui ont amélioré la meilleure de l'année, ou total à la fin de chaque jour.
-- Comme avancement_objectif : ceux qui voient l'objectif voient ses étapes, jamais les performances elles-mêmes.
create or replace function public.courbe_objectif(p_objectif uuid)
returns table (le timestamptz, valeur numeric)
language sql stable security definer set search_path = '' as $$
  with o as (
    select x.*, public.debut_annee(x.annee) as debut, public.debut_annee(x.annee + 1) as fin
    from public.objectifs_perso x where x.id = p_objectif and public.voit_objectif(x.id)
  ), marques as (
    select p.realise_le, p.valeur, case when o.sens = 'min' then p.valeur else -p.valeur end as cle,
           min(case when o.sens = 'min' then p.valeur else -p.valeur end) over (order by p.realise_le, p.id rows between unbounded preceding and 1 preceding) as avant
    from o
    join public.joueurs j on j.user_id = o.user_id
    join public.performances p on p.joueur_id = j.id and p.statut in ('en_attente', 'confirme') and p.realise_le >= o.debut and p.realise_le < o.fin
    join public.disciplines d on d.id = p.discipline_id and d.mode = 'performance' and d.unite = o.unite and d.sens = o.sens
      and public.cle_nom(d.nom) = public.cle_nom(o.nom) and public.cle_nom(d.suffixe) = public.cle_nom(o.suffixe)
    where o.genre = 'marque'
  ), pas as (
    select max(a.le) as le, sum(sum(a.quantite)) over (order by (a.le at time zone 'Europe/Paris')::date) as cumul
    from o join public.objectifs_perso_avancees a on a.objectif_id = o.id
    where o.genre = 'total' group by (a.le at time zone 'Europe/Paris')::date
  )
  select realise_le, valeur from marques where avant is null or cle < avant
  union all
  select le, cumul from pas
  order by 1
$$;

-- ---------- Un mot sur l'objectif d'un pote ----------
create table if not exists public.mots (
  id          uuid primary key default gen_random_uuid(),
  objectif_id uuid not null references public.objectifs_perso (id) on delete cascade,
  groupe_id   uuid not null references public.groupes (id) on delete cascade,
  auteur      uuid not null references auth.users (id) on delete cascade,
  texte       text not null check (char_length(texte) between 2 and 100 and texte = btrim(texte)),
  cree_le     timestamptz not null default now()
);
create index if not exists mots_groupe on public.mots (groupe_id, cree_le desc);
create index if not exists mots_objectif on public.mots (objectif_id);
alter table public.mots enable row level security;
drop policy if exists mots_lecture on public.mots;
create policy mots_lecture on public.mots for select to authenticated using (public.est_membre(groupe_id) and public.voit_objectif(objectif_id));
revoke all on public.mots from anon, public, authenticated;
grant select on public.mots to authenticated;
drop trigger if exists aa_groupe_archive on public.mots;
create trigger aa_groupe_archive before insert on public.mots for each row execute function public.refuser_si_archive();

create or replace function public.ecrire_mot(p_objectif uuid, p_groupe uuid, p_texte text)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.objectifs_perso;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  select x.* into o from public.objectifs_perso x join public.objectifs_perso_partages s on s.objectif_id = x.id and s.groupe_id = p_groupe
    join public.membres m on m.groupe_id = p_groupe and m.user_id = x.user_id and m.statut = 'actif'
    where x.id = p_objectif and x.user_id <> auth.uid();
  if not found then raise exception 'objectif_perso_refuse'; end if;
  if (select count(*) from public.mots where auteur = auth.uid() and objectif_id = p_objectif and cree_le > now() - interval '1 day') >= 5 then
    raise exception 'trop_de_mots';
  end if;
  insert into public.mots (objectif_id, groupe_id, auteur, texte) values (p_objectif, p_groupe, auth.uid(), btrim(p_texte));
  perform public.notifier(array[o.user_id], 'Objectif : ' || o.nom, public.pseudo_de(auth.uid()) || ' : ' || btrim(p_texte), auth.uid());
end;
$$;

-- Son auteur, ou la personne à qui il s'adresse.
create or replace function public.effacer_mot(p_mot uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.mots where id = p_mot and (auteur = auth.uid() or public.est_mon_objectif(objectif_id));
  if not found then raise exception 'mot_refuse'; end if;
end;
$$;

-- ---------- Fléchettes en solo ----------
create table if not exists public.entrainements (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  genre   text not null check (genre in ('501', '301', 'horloge', 'doubles')),
  fleches int not null check (fleches between 1 and 2000),
  touches int not null check (touches between 0 and fleches),
  volee   int check (volee between 0 and 180),
  fini_le timestamptz not null default now()
);
create index if not exists entrainements_user on public.entrainements (user_id, fini_le desc);
alter table public.entrainements enable row level security;
drop policy if exists entrainements_lecture on public.entrainements;
create policy entrainements_lecture on public.entrainements for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.entrainements from anon, public, authenticated;
grant select on public.entrainements to authenticated;

-- touches : cibles touchées (horloge, doubles), 0 au 501 et au 301. volee : la meilleure au 501 et au 301.
create or replace function public.noter_entrainement(p_genre text, p_fleches int, p_touches int, p_volee int default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  insert into public.entrainements (user_id, genre, fleches, touches, volee) values (auth.uid(), p_genre, p_fleches, p_touches, p_volee) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.effacer_entrainement(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.entrainements where id = p_id and user_id = (select auth.uid())
$$;

-- ---------- Rappel du début de mois ----------
create or replace function public.rappeler_objectifs()
returns void language plpgsql security definer set search_path = '' as $$
declare
  x record;
  v_annee int := extract(year from now() at time zone 'Europe/Paris');
begin
  for x in
    select o.user_id, count(*) as nb, bool_or(o.genre = 'total') as totaux
    from public.objectifs_perso o
    where o.annee = v_annee and exists (select 1 from public.abonnements_push a where a.user_id = o.user_id)
      and case when o.genre = 'total' then
            coalesce((select sum(a.quantite) from public.objectifs_perso_avancees a where a.objectif_id = o.id), 0) < o.cible
          else not exists (
            select 1 from public.joueurs j
            join public.performances p on p.joueur_id = j.id and p.statut in ('en_attente', 'confirme') and p.realise_le >= public.debut_annee(v_annee)
              and case when o.sens = 'min' then p.valeur <= o.cible else p.valeur >= o.cible end
            join public.disciplines d on d.id = p.discipline_id and d.mode = 'performance' and d.unite = o.unite and d.sens = o.sens
              and public.cle_nom(d.nom) = public.cle_nom(o.nom) and public.cle_nom(d.suffixe) = public.cle_nom(o.suffixe)
            where j.user_id = o.user_id) end
    group by o.user_id
  loop
    perform public.notifier(array[x.user_id], 'Tes objectifs ' || v_annee,
      case when x.nb = 1 then 'Encore un à tenir.' else 'Encore ' || x.nb || ' à tenir.' end
      || case when x.totaux then ' Mets tes totaux à jour.' else ' Où en es-tu ?' end);
  end loop;
end;
$$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('bro-objectifs', '0 9 1 * *', 'select public.rappeler_objectifs()');
  end if;
end $$;

-- ---------- Droits ----------
revoke execute on function public.rappeler_objectifs() from public, anon, authenticated;
revoke execute on function public.lancer_defi_bande(uuid, uuid, timestamptz, numeric, text), public.annuler_defi_bande(uuid),
  public.reintegrer_membre(uuid, uuid), public.refaire_groupe(uuid, text, boolean, boolean), public.courbe_objectif(uuid),
  public.ecrire_mot(uuid, uuid, text), public.effacer_mot(uuid), public.noter_entrainement(text, int, int, int),
  public.effacer_entrainement(uuid) from public, anon;
grant execute on function public.lancer_defi_bande(uuid, uuid, timestamptz, numeric, text), public.annuler_defi_bande(uuid),
  public.reintegrer_membre(uuid, uuid), public.refaire_groupe(uuid, text, boolean, boolean), public.courbe_objectif(uuid),
  public.ecrire_mot(uuid, uuid, text), public.effacer_mot(uuid), public.noter_entrainement(text, int, int, int),
  public.effacer_entrainement(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('17_bande.sql')
  on conflict (fichier) do update set applique_le = now();
