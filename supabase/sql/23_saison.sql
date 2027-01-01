-- 23_saison.sql : la saison dure un an, trois mois, ou ne finit jamais ; le groupe choisit. À coller après 22. Rejouable.
-- Changer la durée recompte tout depuis le début : aucun point n'est perdu, seules les dates de remise à zéro changent.

alter table public.groupes add column if not exists saison text not null default 'annee';
alter table public.groupes drop constraint if exists groupes_saison_check;
alter table public.groupes add constraint groupes_saison_check check (saison in ('annee', 'trimestre', 'jamais'));
-- Seul qui a créé le groupe la change (règle groupes_renommer, 03_groupes.sql).
grant update (saison) on public.groupes to authenticated;

/* Premier jour de la saison où tombe cette date, heure de Paris. */
create or replace function public.debut_saison(p_saison text, p_date timestamptz)
returns timestamp language sql stable set search_path = '' as $$
  select case p_saison
    when 'trimestre' then date_trunc('quarter', p_date at time zone 'Europe/Paris')
    when 'jamais' then timestamp '2000-01-01'
    else date_trunc('year', p_date at time zone 'Europe/Paris')
  end
$$;
revoke execute on function public.debut_saison(text, timestamptz) from public, anon;
grant execute on function public.debut_saison(text, timestamptz) to authenticated;

-- ---------- Classement de la saison et champions ----------
create or replace view public.v_objectifs_atteints with (security_invoker = on) as
  select distinct on (o.groupe_id, p.joueur_id, o.discipline_id, s.saison)
         o.groupe_id, p.joueur_id, o.discipline_id, o.id as objectif_id, o.points, s.saison, p.id as performance_id, p.realise_le
  from public.objectifs o
  join public.disciplines d on d.id = o.discipline_id
  join public.performances p on p.discipline_id = o.discipline_id and p.statut = 'confirme' and p.preuve_chemin is not null
   and case when d.sens = 'min' then p.valeur <= o.seuil else p.valeur >= o.seuil end
  join public.groupes g on g.id = o.groupe_id
  cross join lateral (select public.debut_saison(g.saison, p.realise_le) as saison) s
  where o.accepte_le is not null
    and s.saison >= public.debut_saison(g.saison, o.accepte_le)
    and p.realise_le < coalesce(o.retire_le, 'infinity')
  order by o.groupe_id, p.joueur_id, o.discipline_id, s.saison, o.points desc, p.realise_le;

-- Une ligne par joueur et saison : matchs + objectifs.
create or replace view public.v_saisons with (security_invoker = on) as
  select x.groupe_id, x.joueur_id, x.saison, sum(x.matchs) as matchs, sum(x.bonus) as bonus,
         sum(x.matchs) + sum(x.bonus) as total, count(*)::int as nb
  from (
    select v.groupe_id, v.joueur_id, public.debut_saison(g.saison, v.joue_le) as saison, v.delta as matchs, 0::numeric as bonus
    from public.elo_variations v join public.groupes g on g.id = v.groupe_id
    union all
    select a.groupe_id, a.joueur_id, a.saison, 0, a.points from public.v_objectifs_atteints a
  ) x
  group by x.groupe_id, x.joueur_id, x.saison;

create or replace view public.v_saison with (security_invoker = on) as
  select s.groupe_id, s.joueur_id, j.nom, j.actif, s.total, s.nb, s.nb >= 3 as classe, s.matchs, s.bonus
  from public.v_saisons s join public.v_joueurs j on j.id = s.joueur_id
  join public.groupes g on g.id = s.groupe_id
  where s.saison = public.debut_saison(g.saison, now());

create or replace view public.v_champions with (security_invoker = on) as
  with c as (
    select s.*, rank() over (partition by s.groupe_id, s.saison order by s.total desc) as rang from public.v_saisons s where s.nb >= 3
  )
  select c.groupe_id, c.saison::date as saison, c.joueur_id, j.nom, c.total
  from c join public.v_joueurs j on j.id = c.joueur_id join public.groupes g on g.id = c.groupe_id
  where c.rang = 1 and c.saison < public.debut_saison(g.saison, now());

-- ---------- Nouvelle édition : même durée de saison ----------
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
  update public.groupes set (idees_cachees, saison) = (select idees_cachees, saison from public.groupes where id = p_groupe) where id = v_nouveau;
  if p_archiver then perform public.archiver_groupe(p_groupe, true); end if;
  update public.profils set groupe_courant = v_nouveau where id = v_uid;
  return v_nouveau;
end;
$$;

insert into public.migrations_appliquees (fichier) values ('23_saison.sql')
  on conflict (fichier) do update set applique_le = now();
notify pgrst, 'reload schema';
