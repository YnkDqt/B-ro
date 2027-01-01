-- 30_annees_passees.sql : les années passées de n'importe quel jeu, même quand on ne connaît que le champion. À coller après 29. Rejouable sans risque.
-- Règles :
--   * une année = qui jouait, et la place de chacun quand on la connaît ; une place inconnue reste vide, jamais un zéro ;
--   * ça ne compte ni pour les points, ni pour le titre en cours : c'est l'histoire du groupe ;
--   * n'importe quel membre ajoute une année ; seuls son auteur et le propriétaire du groupe la changent ou la suppriment.

create table if not exists public.annees_jeu (
  id            uuid primary key default gen_random_uuid(),
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  discipline_id uuid not null references public.disciplines (id), -- un jeu qui a une histoire se range, il ne s'efface pas
  nom           text not null check (char_length(nom) between 2 and 20 and nom = btrim(nom)),
  places        jsonb not null, -- [{ "joueur", "rang" }] ; rang vide : il jouait, on ne sait plus sa place
  cree_par      uuid references auth.users (id) on delete set null,
  cree_le       timestamptz not null default now(),
  unique (discipline_id, nom)
);
create index if not exists annees_jeu_groupe on public.annees_jeu (groupe_id);

alter table public.annees_jeu enable row level security;
drop policy if exists annees_jeu_lecture on public.annees_jeu;
create policy annees_jeu_lecture on public.annees_jeu for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.annees_jeu from anon, public, authenticated;
grant select on public.annees_jeu to authenticated;

-- L'année, verrouillée, si la personne l'a notée ou possède le groupe.
create or replace function public.mon_annee(p_annee uuid)
returns public.annees_jeu language plpgsql security definer set search_path = '' as $$
declare a public.annees_jeu;
begin
  select * into a from public.annees_jeu where id = p_annee for update;
  if not found or not public.est_membre(a.groupe_id) then raise exception 'annee_disparue'; end if;
  perform public.exiger_membre(a.groupe_id);
  if a.cree_par is distinct from auth.uid() and not public.est_proprietaire(a.groupe_id) then raise exception 'annee_refusee'; end if;
  return a;
end;
$$;

-- p_annee vide : en ajouter une. p_places : [{ "joueur", "rang" }], avec au moins un premier.
create or replace function public.enregistrer_annee(p_discipline uuid, p_annee uuid, p_nom text, p_places jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_groupe uuid;
  v_joueurs uuid[];
  v_propre jsonb;
  v_id uuid;
begin
  select groupe_id into v_groupe from public.disciplines where id = p_discipline and mode = 'match';
  if not found or not public.est_membre(v_groupe) then raise exception 'pas_membre'; end if;
  perform public.exiger_membre(v_groupe);
  if char_length(btrim(coalesce(p_nom, ''))) not between 2 and 20 or jsonb_typeof(p_places) is distinct from 'array' or jsonb_array_length(p_places) not between 1 and 20 then raise exception 'annee_incomplete'; end if;
  select array_agg((x ->> 'joueur')::uuid), jsonb_agg(jsonb_build_object('joueur', x ->> 'joueur', 'rang', (x ->> 'rang')::int) order by (x ->> 'rang')::int nulls last, n)
    into v_joueurs, v_propre from jsonb_array_elements(p_places) with ordinality t(x, n);
  if cardinality(v_joueurs) <> (select count(distinct j) from unnest(v_joueurs) j) or not exists (select 1 from jsonb_array_elements(v_propre) x where (x ->> 'rang')::int = 1)
     or exists (select 1 from jsonb_array_elements(v_propre) x where (x ->> 'rang')::int not between 1 and 20) then raise exception 'annee_incomplete'; end if;
  if (select count(*) from public.joueurs where id = any (v_joueurs) and groupe_id = v_groupe) <> cardinality(v_joueurs) then raise exception 'joueur_hors_groupe'; end if;
  if exists (select 1 from public.annees_jeu where discipline_id = p_discipline and nom = btrim(p_nom) and id is distinct from p_annee) then raise exception 'annee_deja_la'; end if;
  if p_annee is null then
    insert into public.annees_jeu (groupe_id, discipline_id, nom, places, cree_par) values (v_groupe, p_discipline, btrim(p_nom), v_propre, auth.uid()) returning id into v_id;
    return v_id;
  end if;
  if (public.mon_annee(p_annee)).discipline_id <> p_discipline then raise exception 'annee_disparue'; end if;
  update public.annees_jeu set nom = btrim(p_nom), places = v_propre where id = p_annee;
  return p_annee;
end;
$$;

create or replace function public.supprimer_annee(p_annee uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare a public.annees_jeu := public.mon_annee(p_annee);
begin
  delete from public.annees_jeu where id = a.id;
end;
$$;

-- Un joueur qui a une histoire ne s'efface pas, comme après un match.
create or replace function public.joueurs_en_annees()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.groupes where id = old.groupe_id)
     and exists (select 1 from public.annees_jeu where groupe_id = old.groupe_id and places @> jsonb_build_array(jsonb_build_object('joueur', old.id))) then raise exception 'deja_joue'; end if;
  return old;
end;
$$;
drop trigger if exists joueurs_en_annees on public.joueurs;
create trigger joueurs_en_annees before delete on public.joueurs for each row execute function public.joueurs_en_annees();

-- ---------- Pronos foot : une année dont on ne connaît que le champion ----------
-- p_palmares : [{ "joueur", "titres", "points" }], ou [{ "joueur", "champion" }].
create or replace function public.enregistrer_palmares(p_groupe uuid, p_saison uuid, p_nom text, p_palmares jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  s public.pronos_saisons;
  v_joueurs uuid[];
  v_propre jsonb;
  v_seul boolean;
  v_id uuid;
begin
  perform public.exiger_membre(p_groupe);
  if jsonb_typeof(p_palmares) is distinct from 'array' or jsonb_array_length(p_palmares) not between 1 and 20 then raise exception 'pronos_invalides'; end if;
  -- On ne connaît que le champion : ni titres ni points, plutôt que des zéros inventés.
  v_seul := exists (select 1 from jsonb_array_elements(p_palmares) x where (x ->> 'champion')::boolean);
  select array_agg((x ->> 'joueur')::uuid), jsonb_agg(jsonb_build_object('joueur', x ->> 'joueur') || case when v_seul then jsonb_build_object('champion', coalesce((x ->> 'champion')::boolean, false))
      else jsonb_build_object('titres', coalesce((x ->> 'titres')::int, 0), 'points', round(coalesce((x ->> 'points')::numeric, 0), 2)) end)
    into v_joueurs, v_propre from jsonb_array_elements(p_palmares) x;
  if cardinality(v_joueurs) <> (select count(distinct j) from unnest(v_joueurs) j)
     or exists (select 1 from jsonb_array_elements(v_propre) x where (x ->> 'titres')::int not between 0 and 20 or (x ->> 'points')::numeric not between 0 and 2000) then raise exception 'pronos_invalides'; end if;
  if (select count(*) from public.joueurs where id = any (v_joueurs) and groupe_id = p_groupe) <> cardinality(v_joueurs) then raise exception 'joueur_hors_groupe'; end if;
  if exists (select 1 from public.pronos_saisons where groupe_id = p_groupe and nom = btrim(p_nom) and id is distinct from p_saison) then raise exception 'pronos_deja_la'; end if;
  if p_saison is null then
    insert into public.pronos_saisons (groupe_id, nom, joueurs, palmares, cree_par, fini_le) values (p_groupe, btrim(p_nom), v_joueurs, v_propre, auth.uid(), now()) returning id into v_id;
    return v_id;
  end if;
  s := public.ma_saison_pronos(p_saison);
  if s.groupe_id <> p_groupe or s.limite is not null then raise exception 'pronos_refuses'; end if;
  update public.pronos_saisons set nom = btrim(p_nom), joueurs = v_joueurs, palmares = v_propre where id = s.id;
  return s.id;
end;
$$;

-- ---------- Export ----------
create or replace function public.exporter_mes_donnees()
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'application', 'B/ro',
    'exporte_le', now(),
    'compte', jsonb_build_object('id', auth.uid(), 'email', auth.jwt() ->> 'email'),
    'profil', (select to_jsonb(p) - 'avatar_chemin' from public.profils p where p.id = (select auth.uid())),
    'objectifs_de_l_annee', (select coalesce(jsonb_agg(to_jsonb(o) - 'user_id' order by o.cree_le), '[]') from public.objectifs_perso o where o.user_id = (select auth.uid())),
    'groupes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'groupe', jsonb_build_object('id', g.id, 'nom', g.nom, 'cree_le', g.cree_le),
        'joueurs', (select coalesce(jsonb_agg(jsonb_build_object('id', j.id, 'nom', j.nom, 'moi', j.user_id = (select auth.uid()))), '[]')
                    from public.v_joueurs j where j.groupe_id = g.id),
        'disciplines', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'nom', d.nom, 'mode', d.mode, 'unite', d.unite, 'categorie', d.categorie, 'archivee', d.archivee)), '[]')
                        from public.disciplines d where d.groupe_id = g.id),
        'resultats', (select coalesce(jsonb_agg(jsonb_build_object(
                        'id', r.id, 'discipline_id', r.discipline_id, 'statut', r.statut, 'joue_le', r.joue_le, 'photo', r.photo_chemin, 'enjeu', r.enjeu, 'tournoi_id', r.tournoi_id, 'tournoi_match', r.tournoi_match,
                        'camps', (select jsonb_agg(jsonb_build_object('rang', c.rang, 'score', c.score,
                                    'joueurs', (select jsonb_agg(cj.joueur_id) from public.camp_joueurs cj where cj.camp_id = c.id))
                                    order by c.numero)
                                  from public.camps c where c.resultat_id = r.id)) order by r.joue_le), '[]')
                      from public.resultats r where r.groupe_id = g.id),
        'performances', (select coalesce(jsonb_agg(jsonb_build_object(
                           'id', p.id, 'discipline_id', p.discipline_id, 'joueur_id', p.joueur_id, 'valeur', p.valeur, 'distance_km', p.distance_km, 'denivele_m', p.denivele_m, 'duree_s', p.duree_s,
                           'realise_le', p.realise_le, 'statut', p.statut, 'preuve', p.preuve_chemin) order by p.realise_le), '[]')
                         from public.performances p where p.groupe_id = g.id),
        'soirees', (select coalesce(jsonb_agg(jsonb_build_object('nom', s.nom, 'debut', s.debut, 'fin', s.fin) order by s.debut), '[]')
                    from public.soirees s where s.groupe_id = g.id),
        'paris', (select coalesce(jsonb_agg(jsonb_build_object(
                    'question', x.question, 'reponses', x.options, 'gage', x.gage, 'statut', x.statut, 'debut', x.debut, 'entre', x.entre, 'bonne_reponse', x.gagnante,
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
                      from public.objectifs o where o.groupe_id = g.id),
        'annonces', (select coalesce(jsonb_agg(jsonb_build_object(
                       'discipline_id', a.discipline_id, 'joueur_id', a.joueur_id, 'valeur', a.valeur, 'cree_le', a.cree_le, 'limite', a.limite, 'etat', a.etat) order by a.cree_le), '[]')
                     from public.v_annonces a where a.groupe_id = g.id),
        'gages', (select coalesce(jsonb_agg(i.texte order by i.cree_le), '[]') from public.idees_gages i where i.groupe_id = g.id),
        'tournois', (select coalesce(jsonb_agg(jsonb_build_object(
                       'id', t.id, 'discipline_id', t.discipline_id, 'formule', t.formule, 'camps', t.camps, 'cree_le', t.cree_le) order by t.cree_le), '[]')
                     from public.tournois t where t.groupe_id = g.id),
        'olympiades', (select coalesce(jsonb_agg(jsonb_build_object(
                         'nom', o.nom, 'debut', o.debut, 'fin', o.fin, 'participants', o.participants, 'equipes', o.equipes, 'close_le', o.close_le,
                         'epreuves', (select coalesce(jsonb_agg(jsonb_build_object('nom', e.nom, 'note', e.note, 'genre', e.genre, 'double', e.compte_double, 'animateur', e.animateur,
                                        'resultat_id', e.resultat_id, 'classement', e.classement) order by e.ordre), '[]')
                                      from public.epreuves e where e.olympiade_id = o.id)) order by o.debut), '[]')
                       from public.olympiades o where o.groupe_id = g.id),
        'concours', public.mes_concours(g.id),
        'pronos', public.mes_pronos(g.id),
        'annees_passees', (select coalesce(jsonb_agg(jsonb_build_object('discipline_id', a.discipline_id, 'nom', a.nom, 'places', a.places) order by a.nom), '[]')
                           from public.annees_jeu a where a.groupe_id = g.id),
        'mes_notes', (select coalesce(jsonb_agg(jsonb_build_object('texte', n.texte, 'photo', n.photo_chemin, 'cree_le', n.cree_le) order by n.cree_le), '[]')
                      from public.notes_partie n where n.groupe_id = g.id and n.auteur = (select auth.uid()))
      ) order by g.cree_le)
      from public.groupes g where public.est_membre(g.id)), '[]'::jsonb)
  )
  where auth.uid() is not null
$$;

-- ---------- Droits ----------
revoke execute on function public.mon_annee(uuid), public.joueurs_en_annees() from public, anon, authenticated;
revoke execute on function public.enregistrer_annee(uuid, uuid, text, jsonb), public.supprimer_annee(uuid) from public, anon;
grant execute on function public.enregistrer_annee(uuid, uuid, text, jsonb), public.supprimer_annee(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('30_annees_passees.sql')
  on conflict (fichier) do update set applique_le = now();
