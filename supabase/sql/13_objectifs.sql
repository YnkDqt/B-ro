-- 13_objectifs.sql : objectifs maison (« 10 km en moins de 50 min = 30 points »). À coller après 12. Rejouable sans risque.
-- Règles (décision de Ynk, 30/12/2026) :
--   * un membre propose un objectif, un autre membre l'accepte (accepté d'office s'il est seul inscrit) ;
--   * réussi avec une performance confirmée ET une preuve, réalisée pendant la saison ;
--   * compte une fois par saison et par joueur ; plusieurs paliers sur le même record : seul le meilleur compte ;
--   * les points s'ajoutent au général de saison (l'Elo par jeu n'en tient pas compte) ;
--   * un objectif accepté vaut pour toute la saison en cours et les suivantes, jamais pour les saisons finies ;
--     retiré, il garde les points des performances réalisées avant son retrait.

create table if not exists public.objectifs (
  id            uuid primary key default gen_random_uuid(),
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  discipline_id uuid not null references public.disciplines (id),
  seuil         numeric(14, 3) not null check (seuil >= 0),
  points        int not null check (points between 1 and 100),
  propose_par   uuid references auth.users (id) on delete set null,
  propose_le    timestamptz not null default now(),
  accepte_par   uuid references auth.users (id) on delete set null,
  accepte_le    timestamptz,
  retire_le     timestamptz
);
create index if not exists objectifs_groupe on public.objectifs (groupe_id);
alter table public.objectifs enable row level security;
drop policy if exists objectifs_lecture on public.objectifs;
create policy objectifs_lecture on public.objectifs for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.objectifs from anon, public, authenticated;
grant select on public.objectifs to authenticated;

create or replace function public.proposer_objectif(p_groupe uuid, p_discipline uuid, p_seuil numeric, p_points int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_seul boolean;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if not exists (select 1 from public.disciplines where id = p_discipline and groupe_id = p_groupe and mode = 'performance' and not archivee) then
    raise exception 'discipline_invalide';
  end if;
  if p_seuil is null or p_seuil < 0 then raise exception 'valeur_invalide'; end if;
  if p_points is null or p_points not between 1 and 100 then raise exception 'points_invalides'; end if;
  v_seul := cardinality(public.membres_actifs(p_groupe)) = 1;
  insert into public.objectifs (groupe_id, discipline_id, seuil, points, propose_par, accepte_par, accepte_le)
    values (p_groupe, p_discipline, p_seuil, p_points, auth.uid(), case when v_seul then auth.uid() end, case when v_seul then now() end)
    returning id into v_id;
  perform public.notifier(public.membres_actifs(p_groupe), 'Nouvel objectif',
    public.pseudo_de(auth.uid()) || ' propose un objectif à ' || p_points || ' points : ' || (select nom from public.disciplines where id = p_discipline) || '.',
    auth.uid());
  return v_id;
end;
$$;

-- Un autre membre accepte. Si l'auteur est devenu seul inscrit, il peut accepter lui-même.
create or replace function public.accepter_objectif(p_objectif uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.objectifs set accepte_par = auth.uid(), accepte_le = now()
    where id = p_objectif and accepte_le is null and retire_le is null and public.est_membre(groupe_id)
      and (propose_par is distinct from auth.uid() or cardinality(public.membres_actifs(groupe_id)) = 1);
  if not found then raise exception 'objectif_refuse'; end if;
end;
$$;

-- Proposition : tout membre peut l'écarter. Objectif accepté : son auteur ou le propriétaire du groupe le retire.
create or replace function public.retirer_objectif(p_objectif uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.objectifs set retire_le = now()
    where id = p_objectif and retire_le is null and public.est_membre(groupe_id)
      and (accepte_le is null or propose_par = auth.uid() or public.est_proprietaire(groupe_id));
  if not found then raise exception 'objectif_refuse'; end if;
end;
$$;

revoke execute on function public.proposer_objectif(uuid, uuid, numeric, int), public.accepter_objectif(uuid),
  public.retirer_objectif(uuid) from public, anon;
grant execute on function public.proposer_objectif(uuid, uuid, numeric, int), public.accepter_objectif(uuid),
  public.retirer_objectif(uuid) to authenticated;

-- ---------- Points gagnés : le meilleur palier par joueur, record et saison ----------
create or replace view public.v_objectifs_atteints with (security_invoker = on) as
  select distinct on (o.groupe_id, p.joueur_id, o.discipline_id, s.saison)
         o.groupe_id, p.joueur_id, o.discipline_id, o.id as objectif_id, o.points, s.saison, p.id as performance_id, p.realise_le
  from public.objectifs o
  join public.disciplines d on d.id = o.discipline_id
  join public.performances p on p.discipline_id = o.discipline_id and p.statut = 'confirme' and p.preuve_chemin is not null
   and case when d.sens = 'min' then p.valeur <= o.seuil else p.valeur >= o.seuil end
  cross join lateral (select date_trunc('quarter', p.realise_le at time zone 'Europe/Paris') as saison) s
  where o.accepte_le is not null
    and s.saison >= date_trunc('quarter', o.accepte_le at time zone 'Europe/Paris')
    and p.realise_le < coalesce(o.retire_le, 'infinity')
  order by o.groupe_id, p.joueur_id, o.discipline_id, s.saison, o.points desc, p.realise_le;

-- Une ligne par joueur et saison : matchs + objectifs.
create or replace view public.v_saisons with (security_invoker = on) as
  select x.groupe_id, x.joueur_id, x.saison, sum(x.matchs) as matchs, sum(x.bonus) as bonus,
         sum(x.matchs) + sum(x.bonus) as total, count(*)::int as nb
  from (
    select v.groupe_id, v.joueur_id, date_trunc('quarter', v.joue_le at time zone 'Europe/Paris') as saison, v.delta as matchs, 0::numeric as bonus
    from public.elo_variations v
    union all
    select a.groupe_id, a.joueur_id, a.saison, 0, a.points from public.v_objectifs_atteints a
  ) x
  group by x.groupe_id, x.joueur_id, x.saison;

create or replace view public.v_saison with (security_invoker = on) as
  select s.groupe_id, s.joueur_id, j.nom, j.actif, s.total, s.nb, s.nb >= 3 as classe, s.matchs, s.bonus
  from public.v_saisons s join public.v_joueurs j on j.id = s.joueur_id
  where s.saison = date_trunc('quarter', now() at time zone 'Europe/Paris');

create or replace view public.v_champions with (security_invoker = on) as
  with c as (
    select s.*, rank() over (partition by s.groupe_id, s.saison order by s.total desc) as rang from public.v_saisons s where s.nb >= 3
  )
  select c.groupe_id, c.saison::date as saison, c.joueur_id, j.nom, c.total
  from c join public.v_joueurs j on j.id = c.joueur_id
  where c.rang = 1 and c.saison < date_trunc('quarter', now() at time zone 'Europe/Paris');

revoke all on public.v_objectifs_atteints, public.v_saisons from anon, public;
grant select on public.v_objectifs_atteints, public.v_saisons to authenticated;

-- ---------- Pastilles et export : les objectifs y figurent aussi ----------
create or replace function public.mes_actions(p_groupe uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'resultats', (select count(*) from public.resultats r
                  where r.groupe_id = p_groupe and r.statut = 'en_attente' and public.peut_confirmer(r.id)),
    'performances', (select count(*) from public.performances p
                     where p.groupe_id = p_groupe and p.statut = 'en_attente' and public.peut_confirmer_perf(p.id)),
    'defis', (select count(*) from public.defis d
              where d.groupe_id = p_groupe and d.statut = 'propose' and d.limite > now()
                and d.cible_id = public.mon_joueur(p_groupe)),
    'paris', (select count(*) from public.paris x
              where x.groupe_id = p_groupe and (
                (x.statut = 'a_confirmer' and x.resolu_par is distinct from (select auth.uid()))
                or (x.statut = 'ouvert' and x.ferme_le > now() and not exists (
                      select 1 from public.mises m where m.pari_id = x.id and m.joueur_id = public.mon_joueur(p_groupe))))),
    'objectifs', (select count(*) from public.objectifs o
                  where o.groupe_id = p_groupe and o.accepte_le is null and o.retire_le is null
                    and o.propose_par is distinct from (select auth.uid())))
  where public.est_membre(p_groupe)
$$;
create or replace function public.exporter_mes_donnees()
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'application', 'B/ro',
    'exporte_le', now(),
    'compte', jsonb_build_object('id', auth.uid(), 'email', auth.jwt() ->> 'email'),
    'profil', (select to_jsonb(p) - 'avatar_chemin' from public.profils p where p.id = (select auth.uid())),
    'groupes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'groupe', jsonb_build_object('id', g.id, 'nom', g.nom, 'cree_le', g.cree_le),
        'joueurs', (select coalesce(jsonb_agg(jsonb_build_object('id', j.id, 'nom', j.nom, 'moi', j.user_id = (select auth.uid()))), '[]')
                    from public.v_joueurs j where j.groupe_id = g.id),
        'disciplines', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'nom', d.nom, 'mode', d.mode, 'unite', d.unite, 'categorie', d.categorie, 'archivee', d.archivee)), '[]')
                        from public.disciplines d where d.groupe_id = g.id),
        'resultats', (select coalesce(jsonb_agg(jsonb_build_object(
                        'id', r.id, 'discipline_id', r.discipline_id, 'statut', r.statut, 'joue_le', r.joue_le,
                        'camps', (select jsonb_agg(jsonb_build_object('rang', c.rang, 'score', c.score,
                                    'joueurs', (select jsonb_agg(cj.joueur_id) from public.camp_joueurs cj where cj.camp_id = c.id))
                                    order by c.numero)
                                  from public.camps c where c.resultat_id = r.id)) order by r.joue_le), '[]')
                      from public.resultats r where r.groupe_id = g.id),
        'performances', (select coalesce(jsonb_agg(jsonb_build_object(
                           'id', p.id, 'discipline_id', p.discipline_id, 'joueur_id', p.joueur_id, 'valeur', p.valeur,
                           'realise_le', p.realise_le, 'statut', p.statut, 'preuve', p.preuve_chemin) order by p.realise_le), '[]')
                         from public.performances p where p.groupe_id = g.id),
        'soirees', (select coalesce(jsonb_agg(jsonb_build_object('nom', s.nom, 'debut', s.debut, 'fin', s.fin) order by s.debut), '[]')
                    from public.soirees s where s.groupe_id = g.id),
        'paris', (select coalesce(jsonb_agg(jsonb_build_object(
                    'question', x.question, 'reponses', x.options, 'gage', x.gage, 'statut', x.statut, 'bonne_reponse', x.gagnante,
                    'choix', (select coalesce(jsonb_agg(jsonb_build_object('joueur_id', m.joueur_id, 'reponse', m.choix,
                                'gage_honore', m.gage_honore)), '[]') from public.mises m where m.pari_id = x.id))
                    order by x.cree_le), '[]')
                  from public.paris x where x.groupe_id = g.id),
        'defis', (select coalesce(jsonb_agg(jsonb_build_object(
                    'discipline_id', d.discipline_id, 'auteur_id', d.auteur_id, 'cible_id', d.cible_id, 'valeur', d.valeur,
                    'message', d.message, 'gage', d.gage, 'limite', d.limite, 'etat', d.etat, 'gage_honore', d.gage_honore)
                    order by d.cree_le), '[]')
                  from public.v_defis d where d.groupe_id = g.id),
        'objectifs', (select coalesce(jsonb_agg(jsonb_build_object(
                        'discipline_id', o.discipline_id, 'seuil', o.seuil, 'points', o.points,
                        'accepte_le', o.accepte_le, 'retire_le', o.retire_le) order by o.propose_le), '[]')
                      from public.objectifs o where o.groupe_id = g.id)
      ) order by g.cree_le)
      from public.groupes g where public.est_membre(g.id)), '[]'::jsonb)
  )
  where auth.uid() is not null
$$;

insert into public.migrations_appliquees (fichier) values ('13_objectifs.sql')
  on conflict (fichier) do update set applique_le = now();
