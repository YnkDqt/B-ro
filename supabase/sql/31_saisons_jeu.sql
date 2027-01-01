-- 31_saisons_jeu.sql : dire qu'un jeu est en cours pour une saison, avec une fin et un rappel. À coller après 30. Rejouable sans risque.
-- Règles :
--   * une saison = un jeu, un nom, qui joue, et si on veut une date de fin et un rappel ; une seule en cours par jeu ;
--   * elle est finie quand on note son classement : soit un match, qui compte pour les points, soit une année du palmarès, qui n'en donne pas ;
--   * si ce classement est effacé, elle redevient en cours toute seule ;
--   * n'importe quel membre la lance ou note sa fin ; seuls son auteur et le propriétaire du groupe la changent ou l'enlèvent.

create table if not exists public.saisons_jeu (
  id            uuid primary key default gen_random_uuid(),
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  discipline_id uuid not null references public.disciplines (id),
  nom           text not null check (char_length(nom) between 2 and 20 and nom = btrim(nom)),
  joueurs       uuid[] not null check (cardinality(joueurs) between 2 and 20),
  fin           date,
  rappel        boolean not null default true,
  resultat_id   uuid references public.resultats (id) on delete set null,
  annee_id      uuid references public.annees_jeu (id) on delete set null,
  cree_par      uuid references auth.users (id) on delete set null,
  cree_le       timestamptz not null default now()
);
create index if not exists saisons_jeu_groupe on public.saisons_jeu (groupe_id);
create index if not exists saisons_jeu_resultat on public.saisons_jeu (resultat_id) where resultat_id is not null;
create index if not exists saisons_jeu_annee on public.saisons_jeu (annee_id) where annee_id is not null;

alter table public.saisons_jeu enable row level security;
drop policy if exists saisons_jeu_lecture on public.saisons_jeu;
create policy saisons_jeu_lecture on public.saisons_jeu for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.saisons_jeu from anon, public, authenticated;
grant select on public.saisons_jeu to authenticated;

-- Vrai tant que son classement n'est pas noté.
create or replace function public.saison_en_cours(s public.saisons_jeu)
returns boolean language sql stable security definer set search_path = '' as $$
  select s.annee_id is null and not exists (select 1 from public.resultats where id = s.resultat_id and statut <> 'annule')
$$;

-- La saison, verrouillée et en cours. p_regler : réservé à son auteur et au propriétaire du groupe.
create or replace function public.ma_saison_jeu(p_saison uuid, p_regler boolean)
returns public.saisons_jeu language plpgsql security definer set search_path = '' as $$
declare s public.saisons_jeu;
begin
  select * into s from public.saisons_jeu where id = p_saison for update;
  if not found or not public.est_membre(s.groupe_id) then raise exception 'saison_disparue'; end if;
  perform public.exiger_membre(s.groupe_id);
  if p_regler and s.cree_par is distinct from auth.uid() and not public.est_proprietaire(s.groupe_id) then raise exception 'saison_refusee'; end if;
  if not public.saison_en_cours(s) then raise exception 'saison_finie'; end if;
  return s;
end;
$$;

-- p_saison vide : en lancer une.
create or replace function public.enregistrer_saison_jeu(p_discipline uuid, p_saison uuid, p_nom text, p_joueurs uuid[], p_fin date, p_rappel boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_groupe uuid;
  s public.saisons_jeu;
  v_id uuid;
begin
  -- Le jeu est verrouillé : deux téléphones ne lancent pas la même saison en même temps.
  select groupe_id into v_groupe from public.disciplines where id = p_discipline and mode = 'match' and not archivee for update;
  if not found or not public.est_membre(v_groupe) then raise exception 'pas_membre'; end if;
  perform public.exiger_membre(v_groupe);
  if char_length(btrim(coalesce(p_nom, ''))) not between 2 and 20 or p_joueurs is null or cardinality(p_joueurs) not between 2 and 20
     or cardinality(p_joueurs) <> (select count(distinct j) from unnest(p_joueurs) j) or p_fin > current_date + 1830 then raise exception 'saison_invalide'; end if;
  if (select count(*) from public.joueurs where id = any (p_joueurs) and groupe_id = v_groupe) <> cardinality(p_joueurs) then raise exception 'joueur_hors_groupe'; end if;
  if exists (select 1 from public.annees_jeu where discipline_id = p_discipline and nom = btrim(p_nom)) then raise exception 'annee_deja_la'; end if;
  if p_saison is null then
    if exists (select 1 from public.saisons_jeu x where x.discipline_id = p_discipline and public.saison_en_cours(x)) then raise exception 'saison_deja_la'; end if;
    insert into public.saisons_jeu (groupe_id, discipline_id, nom, joueurs, fin, rappel, cree_par)
      values (v_groupe, p_discipline, btrim(p_nom), p_joueurs, p_fin, coalesce(p_rappel, true), auth.uid()) returning id into v_id;
    return v_id;
  end if;
  s := public.ma_saison_jeu(p_saison, true);
  if s.discipline_id <> p_discipline then raise exception 'saison_disparue'; end if;
  update public.saisons_jeu set nom = btrim(p_nom), joueurs = p_joueurs, fin = p_fin, rappel = coalesce(p_rappel, true) where id = s.id;
  return s.id;
end;
$$;

-- La fin, en une fois. p_camps : le classement compte comme un match ; sinon p_places : il entre au palmarès, sans points. Renvoie le match, ou rien.
create or replace function public.finir_saison_jeu(p_saison uuid, p_camps jsonb, p_joue_le timestamptz, p_places jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare s public.saisons_jeu := public.ma_saison_jeu(p_saison, false);
begin
  if p_camps is not null then
    s.resultat_id := public.saisir_resultat(s.groupe_id, s.discipline_id, p_camps, p_joue_le);
  else
    s.resultat_id := null;
    s.annee_id := public.enregistrer_annee(s.discipline_id, null, s.nom, p_places);
  end if;
  update public.saisons_jeu set resultat_id = s.resultat_id, annee_id = s.annee_id where id = s.id;
  return s.resultat_id;
end;
$$;

create or replace function public.supprimer_saison_jeu(p_saison uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.saisons_jeu := public.ma_saison_jeu(p_saison, true);
begin
  delete from public.saisons_jeu where id = s.id;
end;
$$;

-- Un joueur inscrit à une saison ne s'efface pas, comme après un match.
create or replace function public.joueurs_en_saisons()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.groupes where id = old.groupe_id)
     and exists (select 1 from public.saisons_jeu where groupe_id = old.groupe_id and old.id = any (joueurs)) then raise exception 'deja_joue'; end if;
  return old;
end;
$$;
drop trigger if exists joueurs_en_saisons on public.joueurs;
create trigger joueurs_en_saisons before delete on public.joueurs for each row execute function public.joueurs_en_saisons();

-- ---------- Rappels : le jour de la fin, puis une semaine après si personne n'a noté le classement ----------
create or replace function public.rappeler_saisons()
returns void language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  for s in select x.*, d.nom as jeu from public.saisons_jeu x join public.disciplines d on d.id = x.discipline_id join public.groupes g on g.id = x.groupe_id
           where x.rappel and x.fin in (current_date, current_date - 7) and g.archive_le is null and public.saison_en_cours(x) loop
    perform public.notifier((select array_agg(user_id) from public.joueurs where id = any (s.joueurs) and user_id is not null), s.jeu || ' ' || s.nom,
      case when s.fin = current_date then 'C’est la fin : qui a gagné ? Note le classement.' else 'Toujours pas de champion ? Note le classement.' end);
  end loop;
end;
$$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('bro-saisons', '0 10 * * *', 'select public.rappeler_saisons()');
  end if;
end $$;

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
        'saisons', (select coalesce(jsonb_agg(jsonb_build_object('discipline_id', s.discipline_id, 'nom', s.nom, 'joueurs', s.joueurs, 'fin', s.fin, 'resultat_id', s.resultat_id) order by s.cree_le), '[]')
                    from public.saisons_jeu s where s.groupe_id = g.id),
        'mes_notes', (select coalesce(jsonb_agg(jsonb_build_object('texte', n.texte, 'photo', n.photo_chemin, 'cree_le', n.cree_le) order by n.cree_le), '[]')
                      from public.notes_partie n where n.groupe_id = g.id and n.auteur = (select auth.uid()))
      ) order by g.cree_le)
      from public.groupes g where public.est_membre(g.id)), '[]'::jsonb)
  )
  where auth.uid() is not null
$$;

-- ---------- Droits ----------
revoke execute on function public.saison_en_cours(public.saisons_jeu), public.ma_saison_jeu(uuid, boolean), public.joueurs_en_saisons(), public.rappeler_saisons() from public, anon, authenticated;
revoke execute on function public.enregistrer_saison_jeu(uuid, uuid, text, uuid[], date, boolean), public.finir_saison_jeu(uuid, jsonb, timestamptz, jsonb), public.supprimer_saison_jeu(uuid) from public, anon;
grant execute on function public.enregistrer_saison_jeu(uuid, uuid, text, uuid[], date, boolean), public.finir_saison_jeu(uuid, jsonb, timestamptz, jsonb), public.supprimer_saison_jeu(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('31_saisons_jeu.sql')
  on conflict (fichier) do update set applique_le = now();
