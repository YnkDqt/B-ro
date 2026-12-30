-- 12_potes_records.sql : potes sans compte, couleur par joueur, records libres (catégorie, sens, unité écrite).
-- À coller après 11. Rejouable sans risque.
-- Règles (décisions de Ynk, 30/12/2026) :
--   * un membre écrit le nom d'un pote sans compte ; celui-ci joue tout de suite ;
--   * une invitation peut porter le nom d'un pote : en s'inscrivant, il reprend ce joueur et tout son historique ;
--   * si personne en face n'a de compte, le résultat compte dès la saisie ; sinon un adversaire confirme ;
--   * chacun choisit sa couleur ; un membre choisit celle d'un pote sans compte.

-- ---------- Joueurs : couleur et retrait d'un pote sans compte ----------
alter table public.joueurs add column if not exists couleur text;
alter table public.joueurs add column if not exists retire boolean not null default false;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'joueurs_couleur') then
    alter table public.joueurs add constraint joueurs_couleur
      check (couleur in ('jaune', 'bleu', 'vert', 'rose', 'violet', 'turquoise', 'citron', 'corail'));
  end if;
end $$;

-- Couleur la moins portée du groupe (la première de la liste à égalité).
create or replace function public.couleur_libre(p_groupe uuid)
returns text language sql stable security definer set search_path = '' as $$
  select c.nom
  from unnest(array['jaune', 'bleu', 'vert', 'rose', 'violet', 'turquoise', 'citron', 'corail']) with ordinality as c (nom, n)
  order by (select count(*) from public.joueurs j where j.groupe_id = p_groupe and j.couleur = c.nom and not j.retire), c.n
  limit 1
$$;
create or replace function public.joueurs_couleur_depart()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.couleur is null then new.couleur := public.couleur_libre(new.groupe_id); end if;
  return new;
end;
$$;
revoke execute on function public.couleur_libre(uuid), public.joueurs_couleur_depart() from public, anon, authenticated;
drop trigger if exists joueurs_couleur_depart on public.joueurs;
create trigger joueurs_couleur_depart before insert on public.joueurs for each row execute function public.joueurs_couleur_depart();

do $$
declare j record;
begin
  for j in select id, groupe_id from public.joueurs where couleur is null order by cree_le, id loop
    update public.joueurs set couleur = public.couleur_libre(j.groupe_id) where id = j.id;
  end loop;
end $$;

create or replace view public.v_joueurs with (security_invoker = on) as
  select j.id, j.groupe_id, j.user_id, j.invite,
         case when j.user_id is null and not j.invite then 'Ancien membre' else j.nom end as nom,
         coalesce(m.statut = 'actif', j.invite and not j.retire) as actif,
         j.couleur
  from public.joueurs j
  left join public.membres m on m.groupe_id = j.groupe_id and m.user_id = j.user_id;

-- ---------- Potes sans compte ----------
-- Ajoute des noms (les vides, trop longs ou déjà pris sont ignorés). Renvoie le nombre de joueurs ajoutés.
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
    if (select count(*) from public.joueurs where groupe_id = p_groupe) >= 100 then raise exception 'trop_de_joueurs'; end if;
    insert into public.joueurs (groupe_id, nom, invite) values (p_groupe, v_nom, true);
    v_nb := v_nb + 1;
  end loop;
  return v_nb;
end;
$$;

create or replace function public.renommer_pote(p_joueur uuid, p_nom text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_nom text := btrim(regexp_replace(coalesce(p_nom, ''), '\s+', ' ', 'g'));
begin
  if char_length(v_nom) not between 1 and 24 then raise exception 'nom_invalide'; end if;
  update public.joueurs set nom = v_nom
    where id = p_joueur and invite and user_id is null and public.est_membre(groupe_id);
  if not found then raise exception 'pote_avec_compte'; end if;
end;
$$;

-- Le pote disparaît des listes ; ce qu'il a joué reste dans l'historique.
create or replace function public.retirer_pote(p_joueur uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.joueurs set retire = true
    where id = p_joueur and invite and user_id is null and public.est_membre(groupe_id);
  if not found then raise exception 'pote_avec_compte'; end if;
  delete from public.invitations where joueur_id = p_joueur;
end;
$$;

create or replace function public.changer_couleur(p_joueur uuid, p_couleur text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.joueurs set couleur = p_couleur
    where id = p_joueur and p_couleur is not null and public.est_membre(groupe_id)
      and (user_id = auth.uid() or (invite and user_id is null));
  if not found then raise exception 'couleur_refusee'; end if;
end;
$$;

-- « C'est moi » : un nouveau membre arrivé par un lien général reprend le pote déjà écrit par les autres.
-- Seulement s'il n'a encore rien fait dans le groupe : son joueur tout neuf disparaît, l'historique du pote devient le sien.
create or replace function public.reprendre_pote(p_joueur uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.joueurs;
  v_moi uuid;
  v_nom text;
begin
  select * into p from public.joueurs where id = p_joueur for update;
  if not found or not public.est_membre(p.groupe_id) then raise exception 'pas_membre'; end if;
  if p.user_id is not null or not p.invite or p.retire then raise exception 'pote_avec_compte'; end if;
  select id, nom into v_moi, v_nom from public.joueurs where groupe_id = p.groupe_id and user_id = auth.uid() for update;
  if exists (select 1 from public.camp_joueurs where joueur_id = v_moi)
     or exists (select 1 from public.performances where joueur_id = v_moi)
     or exists (select 1 from public.mises where joueur_id = v_moi)
     or exists (select 1 from public.defis where v_moi in (auteur_id, cible_id)) then
    raise exception 'deja_joue';
  end if;
  delete from public.joueurs where id = v_moi;
  update public.joueurs set user_id = auth.uid(), invite = false, nom = coalesce(v_nom, nom) where id = p_joueur;
  delete from public.invitations where joueur_id = p_joueur;
end;
$$;

-- ---------- Invitation au nom d'un pote ----------
alter table public.invitations add column if not exists joueur_id uuid references public.joueurs (id) on delete cascade;

drop function if exists public.creer_invitation(uuid);
create or replace function public.creer_invitation(p_groupe uuid, p_joueur uuid default null)
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if p_joueur is not null and not exists (
       select 1 from public.joueurs where id = p_joueur and groupe_id = p_groupe and invite and user_id is null and not retire) then
    raise exception 'pote_avec_compte';
  end if;
  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into public.invitations (code, groupe_id, cree_par, joueur_id, utilisations_max)
    values (v_code, p_groupe, auth.uid(), p_joueur, case when p_joueur is null then 20 else 1 end);
  return v_code;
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
  if v_statut = 'retire' then raise exception 'membre_retire'; end if;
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

revoke execute on function public.ajouter_potes(uuid, text[]), public.renommer_pote(uuid, text), public.retirer_pote(uuid),
  public.reprendre_pote(uuid), public.changer_couleur(uuid, text), public.creer_invitation(uuid, uuid), public.rejoindre_groupe(text) from public, anon;
grant execute on function public.ajouter_potes(uuid, text[]), public.renommer_pote(uuid, text), public.retirer_pote(uuid),
  public.reprendre_pote(uuid), public.changer_couleur(uuid, text), public.creer_invitation(uuid, uuid), public.rejoindre_groupe(text) to authenticated;

-- ---------- Records libres : catégorie, sens, unité écrite ----------
-- sens : 'min' le plus petit gagne, 'max' le plus grand gagne (gainage : un temps, le plus long gagne).
alter table public.disciplines add column if not exists categorie text;
alter table public.disciplines add column if not exists sens text;
alter table public.disciplines add column if not exists suffixe text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'disciplines_libres') then
    alter table public.disciplines add constraint disciplines_libres check (
      (categorie is null or (char_length(categorie) between 2 and 30 and categorie = btrim(categorie)))
      and (sens is null or sens in ('min', 'max'))
      and (suffixe is null or (char_length(suffixe) between 1 and 10 and suffixe = btrim(suffixe))));
  end if;
end $$;
create or replace function public.disciplines_sens()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.mode = 'performance' then
    new.sens := coalesce(new.sens, case when new.unite = 'temps' then 'min' else 'max' end);
  else
    new.sens := null;
  end if;
  return new;
end;
$$;
revoke execute on function public.disciplines_sens() from public, anon, authenticated;
drop trigger if exists disciplines_sens on public.disciplines;
create trigger disciplines_sens before insert on public.disciplines for each row execute function public.disciplines_sens();
update public.disciplines set sens = case when unite = 'temps' then 'min' else 'max' end where mode = 'performance' and sens is null;
grant insert (categorie, sens, suffixe) on public.disciplines to authenticated;
grant update (categorie) on public.disciplines to authenticated;

create or replace view public.v_records_historique with (security_invoker = on) as
  with p as (
    select pf.id, pf.groupe_id, pf.discipline_id, pf.joueur_id, pf.valeur, pf.realise_le, pf.saisi_le, d.unite,
           case when d.sens = 'min' then pf.valeur else -pf.valeur end as cle
    from public.performances pf join public.disciplines d on d.id = pf.discipline_id
    where pf.statut = 'confirme' and pf.preuve_chemin is not null
  ), o as (
    select p.*, min(cle) over (partition by discipline_id order by saisi_le, id rows between unbounded preceding and 1 preceding) as avant
    from p
  )
  select o.id, o.groupe_id, o.discipline_id, o.joueur_id, j.nom, o.valeur, o.unite, o.realise_le, o.saisi_le,
         row_number() over (partition by o.discipline_id order by o.saisi_le desc, o.id desc) = 1 as en_cours
  from o join public.v_joueurs j on j.id = o.joueur_id
  where o.avant is null or o.cle < o.avant;

-- ---------- Face-à-face ----------
-- Bilan de chaque joueur contre chaque autre, tous jeux confondus (résultats confirmés, camps différents).
create or replace view public.v_duels with (security_invoker = on) as
  select r.groupe_id, a.joueur_id, b.joueur_id as adversaire_id,
         count(*) filter (where ca.rang < cb.rang)::int as gagnes,
         count(*) filter (where ca.rang > cb.rang)::int as perdus,
         count(*)::int as nb, max(r.joue_le) as dernier
  from public.resultats r
  join public.camp_joueurs a on a.resultat_id = r.id
  join public.camp_joueurs b on b.resultat_id = r.id and b.camp_id <> a.camp_id
  join public.camps ca on ca.id = a.camp_id
  join public.camps cb on cb.id = b.camp_id
  where r.statut = 'confirme'
  group by r.groupe_id, a.joueur_id, b.joueur_id;
revoke all on public.v_duels from anon, public;
grant select on public.v_duels to authenticated;

-- ---------- Compter tout de suite quand personne ne peut confirmer ----------
alter table public.resultats add column if not exists auto boolean not null default false;
alter table public.performances add column if not exists auto boolean not null default false;

create or replace function public.valider_si_seul(p_resultat uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_groupe uuid;
begin
  if cardinality(public.confirmateurs_resultat(p_resultat)) > 0 then
    update public.resultats set auto = false where id = p_resultat and auto;
    return;
  end if;
  update public.resultats set statut = 'confirme', auto = true, confirme_par = null, confirme_le = now()
    where id = p_resultat and statut = 'en_attente' returning groupe_id into v_groupe;
  if v_groupe is not null then
    insert into public.change_log (groupe_id, resultat_id, par, action, apres)
      values (v_groupe, p_resultat, auth.uid(), 'confirmation', public.resultat_json(p_resultat));
  end if;
end;
$$;
revoke execute on function public.valider_si_seul(uuid) from public, anon, authenticated;

create or replace function public.saisir_resultat(p_groupe uuid, p_discipline uuid, p_camps jsonb, p_joue_le timestamptz default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if not exists (select 1 from public.disciplines where id = p_discipline and groupe_id = p_groupe and not archivee and mode = 'match') then
    raise exception 'discipline_invalide';
  end if;
  insert into public.resultats (groupe_id, discipline_id, saisi_par, joue_le)
    values (p_groupe, p_discipline, auth.uid(), coalesce(least(p_joue_le, now()), now())) returning id into v_id;
  perform public.ecrire_camps(v_id, p_groupe, p_camps);
  insert into public.change_log (groupe_id, resultat_id, par, action, apres)
    values (p_groupe, v_id, auth.uid(), 'saisie', public.resultat_json(v_id));
  perform public.valider_si_seul(v_id);
  return v_id;
end;
$$;

create or replace function public.corriger_resultat(p_resultat uuid, p_camps jsonb, p_discipline uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.resultats;
  v_avant jsonb;
  v_discipline uuid;
begin
  select * into r from public.resultats where id = p_resultat for update;
  if not found or not public.est_membre(r.groupe_id) then raise exception 'correction_refusee'; end if;
  if r.statut = 'annule' then raise exception 'resultat_annule'; end if;
  if r.saisi_par is distinct from auth.uid() and public.mon_camp(p_resultat, auth.uid()) is null then
    raise exception 'correction_refusee';
  end if;
  v_discipline := coalesce(p_discipline, r.discipline_id);
  if v_discipline <> r.discipline_id and not exists (
       select 1 from public.disciplines where id = v_discipline and groupe_id = r.groupe_id and mode = 'match' and not archivee) then
    raise exception 'discipline_invalide';
  end if;
  v_avant := public.resultat_json(p_resultat);
  perform public.ecrire_camps(p_resultat, r.groupe_id, p_camps);
  update public.resultats set discipline_id = v_discipline, statut = 'en_attente', saisi_par = auth.uid(), saisi_le = now(),
    confirme_par = null, confirme_le = null, motif = null, version = version + 1
    where id = p_resultat;
  insert into public.change_log (groupe_id, resultat_id, par, action, avant, apres)
    values (r.groupe_id, p_resultat, auth.uid(), 'correction', v_avant, public.resultat_json(p_resultat));
  perform public.valider_si_seul(p_resultat);
end;
$$;

-- Annuler : l'auteur, tant qu'aucun adversaire n'a confirmé (un résultat compté tout seul reste annulable).
create or replace function public.annuler_resultat(p_resultat uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_groupe uuid;
begin
  update public.resultats set statut = 'annule'
    where id = p_resultat and saisi_par = auth.uid() and public.est_membre(groupe_id)
      and (statut in ('en_attente', 'conteste') or (statut = 'confirme' and auto))
    returning groupe_id into v_groupe;
  if v_groupe is null then raise exception 'annulation_refusee'; end if;
  insert into public.change_log (groupe_id, resultat_id, par, action, apres)
    values (v_groupe, p_resultat, auth.uid(), 'annulation', public.resultat_json(p_resultat));
end;
$$;

-- Performance : un autre membre confirme ; sans autre membre pour le faire, elle compte tout de suite.
create or replace function public.saisir_performance(p_groupe uuid, p_discipline uuid, p_joueur uuid, p_valeur numeric,
  p_realise_le timestamptz default null, p_preuve text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if not exists (select 1 from public.disciplines where id = p_discipline and groupe_id = p_groupe and mode = 'performance' and not archivee) then
    raise exception 'discipline_invalide';
  end if;
  if not exists (select 1 from public.joueurs where id = p_joueur and groupe_id = p_groupe) then raise exception 'joueur_hors_groupe'; end if;
  if p_valeur is null or p_valeur < 0 then raise exception 'valeur_invalide'; end if;
  if p_preuve is not null and not public.preuve_valable(p_groupe, p_preuve) then raise exception 'preuve_invalide'; end if;
  insert into public.performances (groupe_id, discipline_id, joueur_id, valeur, realise_le, saisi_par, preuve_chemin, preuve_par)
    values (p_groupe, p_discipline, p_joueur, p_valeur, coalesce(least(p_realise_le, now()), now()), auth.uid(),
            p_preuve, case when p_preuve is not null then auth.uid() end)
    returning id into v_id;
  if cardinality(public.confirmateurs_perf(v_id)) = 0 then
    update public.performances set statut = 'confirme', auto = true, confirme_le = now() where id = v_id;
  end if;
  return v_id;
end;
$$;

create or replace function public.annuler_performance(p_perf uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.performances set statut = 'annule'
    where id = p_perf and saisi_par = auth.uid() and public.est_membre(groupe_id)
      and (statut in ('en_attente', 'conteste') or (statut = 'confirme' and auto));
  if not found then raise exception 'annulation_refusee'; end if;
end;
$$;

-- ---------- Défis : sens du record, et potes sans compte (défi accepté d'office) ----------
create or replace function public.etat_defi(p_defi uuid)
returns text language plpgsql stable set search_path = '' as $$
declare
  d public.defis;
  v_sens text;
  v_rang_a int;
  v_rang_c int;
begin
  select * into d from public.defis where id = p_defi;
  if not found then return null; end if;
  if d.statut in ('refuse', 'annule') then return d.statut; end if;
  if d.statut = 'propose' then return case when now() > d.limite then 'expire' else 'propose' end; end if;

  select sens into v_sens from public.disciplines where id = d.discipline_id;
  if v_sens is not null then
    -- Performance : une performance confirmée de la cible, réalisée dans la fenêtre, qui bat la valeur.
    if exists (select 1 from public.performances p
               where p.discipline_id = d.discipline_id and p.joueur_id = d.cible_id and p.statut = 'confirme'
                 and p.realise_le between d.cree_le and d.limite
                 and case when v_sens = 'min' then p.valeur < d.valeur else p.valeur > d.valeur end) then
      return 'reussi';
    end if;
    if now() <= d.limite or exists (select 1 from public.performances p
               where p.discipline_id = d.discipline_id and p.joueur_id = d.cible_id and p.statut = 'en_attente'
                 and p.realise_le between d.cree_le and d.limite
                 and case when v_sens = 'min' then p.valeur < d.valeur else p.valeur > d.valeur end) then
      return 'en_cours';
    end if;
    return 'rate';
  end if;

  -- Match : le premier résultat confirmé de la fenêtre où les deux sont dans des camps différents.
  select ca.rang, cc.rang into v_rang_a, v_rang_c
  from public.resultats r
  join public.camp_joueurs ja on ja.resultat_id = r.id and ja.joueur_id = d.auteur_id
  join public.camp_joueurs jc on jc.resultat_id = r.id and jc.joueur_id = d.cible_id and jc.camp_id <> ja.camp_id
  join public.camps ca on ca.id = ja.camp_id
  join public.camps cc on cc.id = jc.camp_id
  where r.discipline_id = d.discipline_id and r.statut = 'confirme' and r.joue_le between d.cree_le and d.limite
  order by r.joue_le, r.saisi_le
  limit 1;
  if found then
    return case when v_rang_c < v_rang_a then 'reussi' when v_rang_c > v_rang_a then 'rate' else 'egalite' end;
  end if;
  if now() <= d.limite or exists (select 1 from public.resultats r
             join public.camp_joueurs ja on ja.resultat_id = r.id and ja.joueur_id = d.auteur_id
             join public.camp_joueurs jc on jc.resultat_id = r.id and jc.joueur_id = d.cible_id and jc.camp_id <> ja.camp_id
             where r.discipline_id = d.discipline_id and r.statut in ('en_attente', 'conteste')
               and r.joue_le between d.cree_le and d.limite) then
    return 'en_cours';
  end if;
  return 'expire';
end;
$$;

create or replace function public.lancer_defi(p_groupe uuid, p_discipline uuid, p_cible uuid, p_limite timestamptz,
  p_valeur numeric default null, p_message text default null, p_gage text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_auteur uuid := public.mon_joueur(p_groupe);
  v_sens text;
  v_valeur numeric := p_valeur;
  v_invite boolean;
  v_id uuid;
begin
  if v_auteur is null then raise exception 'pas_membre'; end if;
  select sens into v_sens from public.disciplines where id = p_discipline and groupe_id = p_groupe and not archivee;
  if not found then raise exception 'discipline_invalide'; end if;
  select invite into v_invite from public.v_joueurs where id = p_cible and groupe_id = p_groupe and actif;
  if not found or p_cible = v_auteur then raise exception 'cible_invalide'; end if;
  if p_limite is null or p_limite <= now() or p_limite > now() + interval '1 year' then raise exception 'date_invalide'; end if;
  if v_sens is null then
    v_valeur := null;
  elsif v_valeur is null then
    select case when v_sens = 'min' then min(valeur) else max(valeur) end into v_valeur
      from public.performances where discipline_id = p_discipline and joueur_id = v_auteur and statut = 'confirme';
    if v_valeur is null then raise exception 'valeur_requise'; end if;
  elsif v_valeur < 0 then
    raise exception 'valeur_invalide';
  end if;
  insert into public.defis (groupe_id, discipline_id, auteur_id, cible_id, valeur, message, gage, limite, statut, repondu_le)
    values (p_groupe, p_discipline, v_auteur, p_cible, v_valeur, nullif(btrim(p_message), ''), nullif(btrim(p_gage), ''), p_limite,
            case when v_invite then 'accepte' else 'propose' end, case when v_invite then now() end)
    returning id into v_id;
  return v_id;
end;
$$;

-- ---------- Pari : seul inscrit, la réponse compte tout de suite ----------
create or replace function public.resoudre_pari(p_pari uuid, p_gagnante int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.paris;
  v_seul boolean;
begin
  select * into p from public.paris where id = p_pari for update;
  if not found or not public.est_membre(p.groupe_id) then raise exception 'pas_membre'; end if;
  if p.statut <> 'ouvert' then raise exception 'pari_pas_ouvert'; end if;
  if p_gagnante is null or p_gagnante < 1 or p_gagnante > array_length(p.options, 1) then raise exception 'choix_invalide'; end if;
  v_seul := cardinality(public.membres_actifs(p.groupe_id)) = 1;
  update public.paris set statut = case when v_seul then 'resolu' else 'a_confirmer' end, gagnante = p_gagnante,
    resolu_par = auth.uid(), resolu_le = now(), ferme_le = least(ferme_le, now())
    where id = p_pari;
end;
$$;

insert into public.migrations_appliquees (fichier) values ('12_potes_records.sql')
  on conflict (fichier) do update set applique_le = now();
