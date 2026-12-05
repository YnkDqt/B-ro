-- 09_actions_export.sql : ce qui attend ma réponse (pastilles de l'app) et export de mes données.
-- À coller après 08. Rejouable sans risque. Ne crée aucune table.

-- ---------- Ce qui attend la personne connectée dans un groupe ----------
-- resultats / performances : à confirmer par moi ; defis : à relever ; paris : réponse à confirmer,
-- ou pari ouvert où je n'ai pas encore choisi.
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
                      select 1 from public.mises m where m.pari_id = x.id and m.joueur_id = public.mon_joueur(p_groupe))))))
  where public.est_membre(p_groupe)
$$;
revoke execute on function public.mes_actions(uuid) from public, anon;
grant execute on function public.mes_actions(uuid) to authenticated;

-- ---------- Export (droit d'accès) ----------
-- Tout ce que la personne peut lire : son profil et, pour chaque groupe dont elle est membre actif,
-- les joueurs, disciplines, résultats, performances, soirées, paris et défis. Les photos de preuve
-- ne sont pas incluses (seulement leur nom de fichier). Lu avec ses propres droits.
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
        'disciplines', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'nom', d.nom, 'mode', d.mode, 'unite', d.unite, 'archivee', d.archivee)), '[]')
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
                  from public.v_defis d where d.groupe_id = g.id)
      ) order by g.cree_le)
      from public.groupes g where public.est_membre(g.id)), '[]'::jsonb)
  )
  where auth.uid() is not null
$$;
revoke execute on function public.exporter_mes_donnees() from public, anon;
grant execute on function public.exporter_mes_donnees() to authenticated;

insert into public.migrations_appliquees (fichier) values ('09_actions_export.sql')
  on conflict (fichier) do update set applique_le = now();
