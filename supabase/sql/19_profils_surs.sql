-- 19_profils_surs.sql : prendre le profil d'un pote sans se tromper.
-- Une personne ne prend qu'un seul profil par groupe ; elle voit d'abord ce qu'il contient ;
-- le créateur du groupe peut séparer un compte d'un profil pris par erreur. À exécuter après 18. Rejouable.

-- repris_le : quand ce profil, écrit par un pote, a été pris par un compte. nom_avant : le nom écrit par les potes.
alter table public.joueurs add column if not exists repris_le timestamptz;
alter table public.joueurs add column if not exists nom_avant text;
-- Compte supprimé ou séparé : le lien entre ce profil et la personne ne laisse pas de trace.
create or replace function public.joueurs_oublier_reprise()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.nom_avant := null;
  new.repris_le := null;
  return new;
end;
$$;
drop trigger if exists joueurs_oublier_reprise on public.joueurs;
create trigger joueurs_oublier_reprise before update on public.joueurs for each row
  when (old.user_id is not null and new.user_id is null) execute function public.joueurs_oublier_reprise();

-- ---------- Ce qu'un profil contient ----------
create or replace function public.traces_joueur(p_joueur uuid)
returns table (parties int, records int, derniere timestamptz)
language sql stable security definer set search_path = '' as $$
  with m as (
    select r.joue_le from public.camp_joueurs cj join public.camps c on c.id = cj.camp_id join public.resultats r on r.id = c.resultat_id
    where cj.joueur_id = p_joueur and r.statut <> 'annule'
  ), p as (
    select realise_le from public.performances where joueur_id = p_joueur and statut <> 'annule'
  )
  select (select count(*)::int from m), (select count(*)::int from p),
         greatest((select max(joue_le) from m), (select max(realise_le) from p))
$$;

create or replace function public.apercu_pote(p_joueur uuid)
returns table (nom text, parties int, records int, derniere timestamptz)
language sql stable security definer set search_path = '' as $$
  select j.nom, t.parties, t.records, t.derniere
  from public.joueurs j cross join lateral public.traces_joueur(j.id) t
  where j.id = p_joueur and public.est_membre(j.groupe_id)
$$;

-- Avant de rejoindre : le nom du groupe et, si le lien est au nom d'un pote, ce que son profil contient. Il faut le code.
create or replace function public.apercu_invitation(p_code text)
returns table (groupe text, membre boolean, pote text, parties int, records int, derniere timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_inv public.invitations;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  select * into v_inv from public.invitations where code = upper(btrim(p_code));
  if not found then raise exception 'invitation_inconnue'; end if;
  if v_inv.expire_le < now() or v_inv.utilisations >= v_inv.utilisations_max then raise exception 'invitation_expiree'; end if;
  return query
    select g.nom, exists (select 1 from public.membres m where m.groupe_id = g.id and m.user_id = auth.uid()), j.nom, t.parties, t.records, t.derniere
    from public.groupes g
    left join public.joueurs j on j.id = v_inv.joueur_id and j.invite and j.user_id is null and not j.retire
    left join lateral public.traces_joueur(j.id) t on j.id is not null
    where g.id = v_inv.groupe_id;
end;
$$;

-- ---------- Prendre un profil : une seule fois par groupe ----------
create or replace function public.reprendre_pote(p_joueur uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.joueurs;
  v_moi uuid;
  v_nom text;
  v_repris timestamptz;
begin
  select * into p from public.joueurs where id = p_joueur for update;
  if not found or not public.est_membre(p.groupe_id) then raise exception 'pas_membre'; end if;
  if p.user_id is not null or not p.invite or p.retire then raise exception 'pote_avec_compte'; end if;
  select id, nom, repris_le into v_moi, v_nom, v_repris from public.joueurs where groupe_id = p.groupe_id and user_id = auth.uid() for update;
  if v_repris is not null then raise exception 'deja_repris'; end if;
  if exists (select 1 from public.camp_joueurs where joueur_id = v_moi)
     or exists (select 1 from public.performances where joueur_id = v_moi)
     or exists (select 1 from public.mises where joueur_id = v_moi)
     or exists (select 1 from public.defis where v_moi in (auteur_id, cible_id)) then
    raise exception 'deja_joue';
  end if;
  delete from public.joueurs where id = v_moi;
  update public.joueurs set user_id = auth.uid(), invite = false, nom = coalesce(v_nom, nom), nom_avant = p.nom, repris_le = now() where id = p_joueur;
  delete from public.invitations where joueur_id = p_joueur;
end;
$$;

-- p_sans_profil : le lien porte le nom d'un pote, mais ce n'est pas moi : j'entre avec un profil neuf.
drop function if exists public.rejoindre_groupe(text);
create or replace function public.rejoindre_groupe(p_code text, p_sans_profil boolean default false)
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
    if v_inv.joueur_id is not null and not coalesce(p_sans_profil, false) then
      update public.joueurs set user_id = v_uid, invite = false, nom_avant = nom, repris_le = now(), nom = coalesce(v_pseudo, nom)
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

-- ---------- Séparer un compte d'un profil ----------
-- Le créateur du groupe répare une erreur : le profil redevient celui d'un pote sans compte, avec tout son historique ;
-- la personne reste dans le groupe avec un profil neuf. p_nom : le nom à rendre au profil. Renvoie son profil neuf.
create or replace function public.detacher_membre(p_joueur uuid, p_nom text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  j public.joueurs;
  v_nom text := btrim(regexp_replace(coalesce(p_nom, ''), '\s+', ' ', 'g'));
  v_pseudo text;
  v_neuf uuid;
begin
  select * into j from public.joueurs where id = p_joueur for update;
  if not found or not public.est_proprietaire(j.groupe_id) then raise exception 'pas_proprietaire'; end if;
  if exists (select 1 from public.groupes where id = j.groupe_id and archive_le is not null) then raise exception 'groupe_archive'; end if;
  if j.user_id is null or j.user_id = auth.uid()
     or not exists (select 1 from public.membres where groupe_id = j.groupe_id and user_id = j.user_id and statut = 'actif') then
    raise exception 'detacher_refuse';
  end if;
  if char_length(v_nom) not between 1 and 24 then raise exception 'nom_invalide'; end if;
  v_pseudo := coalesce((select pseudo from public.profils where id = j.user_id), 'Joueur');
  if lower(v_nom) = lower(v_pseudo)
     or exists (select 1 from public.v_joueurs v where v.groupe_id = j.groupe_id and v.actif and v.id <> j.id and lower(v.nom) = lower(v_nom)) then
    raise exception 'nom_pris';
  end if;
  update public.joueurs set user_id = null, invite = true, retire = false, nom = v_nom where id = j.id;
  insert into public.joueurs (groupe_id, user_id, nom) values (j.groupe_id, j.user_id, v_pseudo) returning id into v_neuf;
  -- Un pote sans compte ne peut pas répondre : ses défis en attente sont acceptés d'office, comme les nouveaux.
  update public.defis set statut = 'accepte', repondu_le = now() where cible_id = j.id and statut = 'propose';
  perform public.notifier(array[j.user_id], 'Profil corrigé', 'Le profil de ' || v_nom || ' n’est plus le tien dans ' || (select nom from public.groupes where id = j.groupe_id) || '.', auth.uid());
  return v_neuf;
end;
$$;

-- Le nom écrit par les potes, pour le proposer au moment de séparer.
create or replace view public.v_joueurs with (security_invoker = on) as
  select j.id, j.groupe_id, j.user_id, j.invite,
         case when j.user_id is null and not j.invite then 'Ancien membre' else j.nom end as nom,
         coalesce(m.statut = 'actif', j.invite and not j.retire) as actif,
         j.couleur, j.nom_avant
  from public.joueurs j
  left join public.membres m on m.groupe_id = j.groupe_id and m.user_id = j.user_id;

-- ---------- Droits ----------
revoke execute on function public.traces_joueur(uuid), public.joueurs_oublier_reprise() from public, anon, authenticated;
revoke execute on function public.apercu_pote(uuid), public.apercu_invitation(text), public.reprendre_pote(uuid),
  public.rejoindre_groupe(text, boolean), public.detacher_membre(uuid, text) from public, anon;
grant execute on function public.apercu_pote(uuid), public.apercu_invitation(text), public.reprendre_pote(uuid),
  public.rejoindre_groupe(text, boolean), public.detacher_membre(uuid, text) to authenticated;

insert into public.migrations_appliquees (fichier) values ('19_profils_surs.sql')
  on conflict (fichier) do update set applique_le = now();
