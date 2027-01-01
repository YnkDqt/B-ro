-- 27_olympiades.sql : olympiades (un week-end, plusieurs épreuves, un classement). À coller après 26. Rejouable sans risque.
-- Règles :
--   * n'importe quel membre monte une olympiade, change son programme à tout moment et note les épreuves ;
--   * une épreuve sur un jeu de l'app est un résultat ordinaire (confirmation, Elo) ; une épreuve inventée garde son classement ici ;
--   * les points se calculent depuis ces classements, toujours de la même façon (src/olympiades/calcul.js) : corriger une épreuve corrige tout ;
--   * jusqu'à 20 camps par match, et 10 personnes par camp.

create table if not exists public.olympiades (
  id           uuid primary key default gen_random_uuid(),
  groupe_id    uuid not null references public.groupes (id) on delete cascade,
  nom          text not null check (char_length(nom) between 2 and 40 and nom = btrim(nom)),
  debut        date not null,
  fin          date not null,
  participants uuid[] not null,
  equipes      jsonb not null default '[]' check (jsonb_typeof(equipes) = 'array'), -- [{ "nom", "joueurs": [uuid…] }] ; vide : sans équipes fixes
  cree_par     uuid references auth.users (id) on delete set null,
  cree_le      timestamptz not null default now(),
  close_le     timestamptz, -- terminée : le podium est annoncé
  check (fin between debut and debut + 30)
);
create index if not exists olympiades_groupe on public.olympiades (groupe_id, debut desc);

create table if not exists public.epreuves (
  id            uuid primary key default gen_random_uuid(),
  olympiade_id  uuid not null references public.olympiades (id) on delete cascade,
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  nom           text not null check (char_length(nom) between 2 and 40 and nom = btrim(nom)),
  note          text check (char_length(note) between 1 and 280),
  discipline_id uuid references public.disciplines (id) on delete set null, -- vide : épreuve inventée
  genre         text not null check (genre in ('seul', 'equipes', 'melange')), -- chacun pour soi, équipes fixes, équipes du moment
  compte_double boolean not null default false,
  ordre         int not null,
  resultat_id   uuid references public.resultats (id) on delete set null,
  classement    jsonb check (jsonb_typeof(classement) = 'array'), -- épreuve inventée : [{ "joueurs": [uuid…], "rang" }]
  cree_le       timestamptz not null default now()
);
create index if not exists epreuves_olympiade on public.epreuves (olympiade_id, ordre);
create unique index if not exists epreuves_resultat on public.epreuves (resultat_id) where resultat_id is not null;

alter table public.olympiades enable row level security;
alter table public.epreuves enable row level security;
drop policy if exists olympiades_lecture on public.olympiades;
create policy olympiades_lecture on public.olympiades for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists epreuves_lecture on public.epreuves;
create policy epreuves_lecture on public.epreuves for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.olympiades, public.epreuves from anon, public, authenticated;
grant select on public.olympiades, public.epreuves to authenticated;

do $$
declare t text;
begin
  foreach t in array array['olympiades', 'epreuves'] loop
    execute format('drop trigger if exists aa_groupe_archive on public.%I', t);
    execute format('create trigger aa_groupe_archive before insert on public.%I for each row execute function public.refuser_si_archive()', t);
  end loop;
end $$;

-- Membre d'un groupe qui n'est pas archivé, sinon une erreur.
create or replace function public.exiger_membre(p_groupe uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if exists (select 1 from public.groupes where id = p_groupe and archive_le is not null) then raise exception 'groupe_archive'; end if;
end;
$$;

-- ---------- Monter une olympiade ----------
-- Chacun une seule fois, dans une équipe au plus, et tous du groupe. Qui est parti depuis peut rester inscrit.
create or replace function public.verifier_equipes(p_groupe uuid, p_participants uuid[], p_equipes jsonb)
returns void language plpgsql stable security definer set search_path = '' as $$
declare v_dedans text[];
begin
  if p_participants is null or cardinality(p_participants) not between 2 and 40 or jsonb_typeof(p_equipes) is distinct from 'array' then raise exception 'olympiade_invalide'; end if;
  if (select count(*) from public.joueurs j where j.groupe_id = p_groupe and j.id = any (p_participants)) <> cardinality(p_participants) then raise exception 'olympiade_invalide'; end if;
  if jsonb_array_length(p_equipes) = 0 then return; end if;
  if jsonb_array_length(p_equipes) not between 2 and 10 then raise exception 'olympiade_invalide'; end if;
  if exists (select 1 from jsonb_array_elements(p_equipes) e
             where coalesce(char_length(btrim(e ->> 'nom')), 0) not between 1 and 30
                or case when jsonb_typeof(e -> 'joueurs') = 'array' then jsonb_array_length(e -> 'joueurs') not between 1 and 10 else true end) then raise exception 'olympiade_invalide'; end if;
  select array_agg(j) into v_dedans from jsonb_array_elements(p_equipes) e, jsonb_array_elements_text(e -> 'joueurs') j;
  if cardinality(v_dedans) <> (select count(distinct j) from unnest(v_dedans) j) or not v_dedans <@ p_participants::text[] then raise exception 'olympiade_invalide'; end if;
end;
$$;

-- p_olympiade null : en créer une. Sinon la changer, même en cours.
create or replace function public.enregistrer_olympiade(p_groupe uuid, p_olympiade uuid, p_nom text, p_debut date, p_fin date, p_participants uuid[], p_equipes jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := p_olympiade;
begin
  perform public.exiger_membre(p_groupe);
  if p_debut is null or p_fin is null or p_fin not between p_debut and p_debut + 30 then raise exception 'olympiade_dates'; end if;
  perform public.verifier_equipes(p_groupe, p_participants, p_equipes);
  if v_id is null then
    if (select count(*) from public.olympiades where groupe_id = p_groupe and cree_le > now() - interval '1 day') >= 10 then raise exception 'trop_d_olympiades'; end if;
    insert into public.olympiades (groupe_id, nom, debut, fin, participants, equipes, cree_par) values (p_groupe, btrim(p_nom), p_debut, p_fin, p_participants, p_equipes, auth.uid()) returning id into v_id;
  else
    update public.olympiades set nom = btrim(p_nom), debut = p_debut, fin = p_fin, participants = p_participants, equipes = p_equipes where id = v_id and groupe_id = p_groupe;
    if not found then raise exception 'olympiade_invalide'; end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.clore_olympiade(p_olympiade uuid, p_close boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.exiger_membre((select groupe_id from public.olympiades where id = p_olympiade));
  update public.olympiades set close_le = case when p_close then now() end where id = p_olympiade;
end;
$$;

-- Les matchs déjà joués restent, comme des matchs ordinaires.
create or replace function public.supprimer_olympiade(p_olympiade uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.olympiades where id = p_olympiade and public.est_membre(groupe_id) and (cree_par = auth.uid() or public.est_proprietaire(groupe_id));
  if not found then raise exception 'olympiade_refusee'; end if;
end;
$$;

-- ---------- Le programme ----------
-- p_epreuve null : en ajouter une à la fin. Sinon la changer ; une fois notée, le jeu ne change plus.
create or replace function public.enregistrer_epreuve(p_olympiade uuid, p_epreuve uuid, p_nom text, p_note text, p_discipline uuid, p_genre text, p_double boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  o public.olympiades;
  e public.epreuves;
  v_id uuid := p_epreuve;
  v_note text := nullif(btrim(left(coalesce(p_note, ''), 280)), '');
begin
  select * into o from public.olympiades where id = p_olympiade for update;
  perform public.exiger_membre(o.groupe_id);
  if p_genre = 'equipes' and jsonb_array_length(o.equipes) = 0 then raise exception 'epreuve_invalide'; end if;
  if p_discipline is not null and not exists (select 1 from public.disciplines where id = p_discipline and groupe_id = o.groupe_id and mode = 'match') then raise exception 'epreuve_invalide'; end if;
  if v_id is null then
    if (select count(*) from public.epreuves where olympiade_id = o.id) >= 50 then raise exception 'trop_d_epreuves'; end if;
    insert into public.epreuves (olympiade_id, groupe_id, nom, note, discipline_id, genre, compte_double, ordre)
      values (o.id, o.groupe_id, btrim(p_nom), v_note, p_discipline, p_genre, coalesce(p_double, false), (select coalesce(max(ordre), 0) + 1 from public.epreuves where olympiade_id = o.id))
      returning id into v_id;
  else
    select * into e from public.epreuves where id = v_id and olympiade_id = o.id for update;
    if not found then raise exception 'epreuve_disparue'; end if;
    if e.discipline_id is distinct from p_discipline and (e.classement is not null or exists (select 1 from public.resultats where id = e.resultat_id and statut <> 'annule')) then raise exception 'epreuve_notee'; end if;
    update public.epreuves set nom = btrim(p_nom), note = v_note, discipline_id = p_discipline, genre = p_genre, compte_double = coalesce(p_double, false),
      resultat_id = case when discipline_id is distinct from p_discipline then null else resultat_id end where id = v_id;
  end if;
  return v_id;
end;
$$;

-- Échange sa place avec la voisine du dessus (p_sens -1) ou du dessous (1). Au bout, rien ne bouge.
create or replace function public.deplacer_epreuve(p_epreuve uuid, p_sens int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.epreuves;
  v public.epreuves;
begin
  select * into e from public.epreuves where id = p_epreuve;
  if not found then raise exception 'epreuve_disparue'; end if;
  perform public.exiger_membre(e.groupe_id);
  perform 1 from public.olympiades where id = e.olympiade_id for update;
  select * into e from public.epreuves where id = p_epreuve;
  select * into v from public.epreuves where olympiade_id = e.olympiade_id and case when p_sens < 0 then ordre < e.ordre else ordre > e.ordre end
    order by case when p_sens < 0 then -ordre else ordre end limit 1;
  if v.id is null then return; end if;
  update public.epreuves set ordre = case when id = e.id then v.ordre else e.ordre end where id in (e.id, v.id);
end;
$$;

-- Son match, s'il y en a un, reste dans le journal et le classement.
create or replace function public.retirer_epreuve(p_epreuve uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.epreuves where id = p_epreuve and public.est_membre(groupe_id);
  if not found then raise exception 'epreuve_disparue'; end if;
end;
$$;

-- ---------- Noter ----------
-- Rattache un match à son épreuve. Une épreuve se libère si son match a été effacé ou contesté.
create or replace function public.lier_epreuve(p_resultat uuid, p_epreuve uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.epreuves;
  r public.resultats;
begin
  select * into e from public.epreuves where id = p_epreuve for update;
  if not found then raise exception 'epreuve_disparue'; end if;
  perform public.exiger_membre(e.groupe_id);
  select * into r from public.resultats where id = p_resultat;
  if not found or r.groupe_id <> e.groupe_id or r.discipline_id is distinct from e.discipline_id or r.saisi_par is distinct from auth.uid() or r.statut = 'annule'
     or exists (select 1 from public.epreuves where resultat_id = r.id) then raise exception 'epreuve_invalide'; end if;
  if exists (select 1 from public.resultats where id = e.resultat_id and statut not in ('annule', 'conteste')) then raise exception 'epreuve_notee'; end if;
  update public.epreuves set resultat_id = r.id where id = e.id;
end;
$$;

-- p_camps : comme saisir_resultat. Sur un jeu de l'app, ça crée le match ; sinon le classement se garde ici, et se refait à volonté (null : l'effacer).
create or replace function public.noter_epreuve(p_epreuve uuid, p_camps jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  e public.epreuves;
  v_id uuid;
  v_nb int;
  v_ids text[];
begin
  select * into e from public.epreuves where id = p_epreuve for update;
  if not found then raise exception 'epreuve_disparue'; end if;
  perform public.exiger_membre(e.groupe_id);
  if e.discipline_id is not null then
    if exists (select 1 from public.resultats where id = e.resultat_id and statut not in ('annule', 'conteste')) then raise exception 'epreuve_notee'; end if;
    v_id := public.saisir_resultat(e.groupe_id, e.discipline_id, p_camps);
    perform public.lier_epreuve(v_id, e.id);
    return v_id;
  end if;
  if p_camps is not null then
    if jsonb_typeof(p_camps) <> 'array' then raise exception 'camps_invalides'; end if;
    v_nb := jsonb_array_length(p_camps);
    if v_nb not between 2 and 20 then raise exception 'nombre_de_camps'; end if;
    if exists (select 1 from jsonb_array_elements(p_camps) c
               where case when jsonb_typeof(c -> 'joueurs') = 'array' then jsonb_array_length(c -> 'joueurs') not between 1 and 10 else true end) then raise exception 'camp_vide_ou_trop_grand'; end if;
    if exists (select 1 from jsonb_array_elements(p_camps) c where coalesce((c ->> 'rang')::int, 0) not between 1 and v_nb)
       or (select min((c ->> 'rang')::int) from jsonb_array_elements(p_camps) c) <> 1 then raise exception 'rang_invalide'; end if;
    select array_agg(j) into v_ids from jsonb_array_elements(p_camps) c, jsonb_array_elements_text(c -> 'joueurs') j;
    if cardinality(v_ids) <> (select count(distinct j) from unnest(v_ids) j) then raise exception 'joueur_en_double'; end if;
    if (select count(*) from public.joueurs x where x.groupe_id = e.groupe_id and x.id::text = any (v_ids)) <> cardinality(v_ids) then raise exception 'joueur_hors_groupe'; end if;
    p_camps := (select jsonb_agg(jsonb_build_object('joueurs', c -> 'joueurs', 'rang', (c ->> 'rang')::int)) from jsonb_array_elements(p_camps) c);
  end if;
  update public.epreuves set classement = p_camps where id = e.id;
  return null;
end;
$$;

-- Un inscrit à une olympiade ne disparaît pas en prenant un autre profil.
create or replace function public.joueurs_en_olympiade()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.groupes where id = old.groupe_id)
     and (exists (select 1 from public.olympiades where groupe_id = old.groupe_id and old.id = any (participants))
          or exists (select 1 from public.epreuves where groupe_id = old.groupe_id and classement::text like '%' || old.id || '%')) then
    raise exception 'deja_joue';
  end if;
  return old;
end;
$$;
drop trigger if exists joueurs_en_olympiade on public.joueurs;
create trigger joueurs_en_olympiade before delete on public.joueurs for each row execute function public.joueurs_en_olympiade();

-- ---------- Matchs : comme en 04, jusqu'à 20 camps de 10 ----------
alter table public.camps drop constraint if exists camps_numero_check, drop constraint if exists camps_rang_check;
alter table public.camps add constraint camps_numero_check check (numero between 1 and 20), add constraint camps_rang_check check (rang between 1 and 20);

create or replace function public.ecrire_camps(p_resultat uuid, p_groupe uuid, p_camps jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_nb int;
  v_camp jsonb;
  v_num int := 0;
  v_ids uuid[];
  v_tous uuid[] := '{}';
  v_camp_id uuid;
  v_rang int;
  v_score int;
begin
  if jsonb_typeof(p_camps) is distinct from 'array' then raise exception 'camps_invalides'; end if;
  v_nb := jsonb_array_length(p_camps);
  if v_nb < 2 or v_nb > 20 then raise exception 'nombre_de_camps'; end if;

  for v_camp in select value from jsonb_array_elements(p_camps) loop
    v_num := v_num + 1;
    select array_agg(x::uuid order by x::uuid) into v_ids from jsonb_array_elements_text(v_camp -> 'joueurs') as x;
    if v_ids is null or cardinality(v_ids) < 1 or cardinality(v_ids) > 10 then raise exception 'camp_vide_ou_trop_grand'; end if;
    if v_tous && v_ids then raise exception 'joueur_en_double'; end if;
    v_tous := v_tous || v_ids;
    if (select count(*) from public.joueurs j where j.id = any (v_ids) and j.groupe_id = p_groupe) <> cardinality(v_ids) then
      raise exception 'joueur_hors_groupe';
    end if;
    v_rang := (v_camp ->> 'rang')::int;
    v_score := (v_camp ->> 'score')::int;
    if v_rang is null or v_rang < 1 or v_rang > v_nb then raise exception 'rang_invalide'; end if;

    insert into public.camps (resultat_id, groupe_id, numero, rang, score, cle)
      values (p_resultat, p_groupe, v_num, v_rang, v_score, array_to_string(v_ids, '+'))
      on conflict (resultat_id, numero) do update set rang = excluded.rang, score = excluded.score, cle = excluded.cle
      returning id into v_camp_id;
    delete from public.camp_joueurs where camp_id = v_camp_id and joueur_id <> all (v_ids);
    delete from public.camp_joueurs where resultat_id = p_resultat and camp_id <> v_camp_id and joueur_id = any (v_ids);
    insert into public.camp_joueurs (camp_id, resultat_id, groupe_id, joueur_id)
      select v_camp_id, p_resultat, p_groupe, unnest(v_ids)
      on conflict (camp_id, joueur_id) do nothing;
  end loop;
  if (select min((e ->> 'rang')::int) from jsonb_array_elements(p_camps) e) <> 1 then raise exception 'rang_invalide'; end if;
  delete from public.camps where resultat_id = p_resultat and numero > v_nb;
end;
$$;

-- Comme en 21, et la partie d'une épreuve prend sa place dans l'olympiade. Épreuve déjà notée : le match compte quand même, à part.
create or replace function public.conclure_partie(p_partie uuid, p_discipline uuid, p_camps jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  p public.parties;
  v_genre text;
  v_gage text;
begin
  select * into p from public.parties where id = p_partie for update;
  if not found or not public.est_membre(p.groupe_id) then raise exception 'pas_membre'; end if;
  if p.statut = 'finie' then return p.resultat_id; end if;
  if p.statut <> 'en_cours' then raise exception 'partie_modifiee'; end if;
  p.resultat_id := public.saisir_resultat(p.groupe_id, p_discipline, p_camps);
  v_genre := p.etat ->> 'enjeu';
  if v_genre = 'addition' then v_gage := 'Payer l’addition'; end if;
  if v_genre = 'gage' then select texte into v_gage from public.idees_gages where groupe_id = p.groupe_id order by random() limit 1; end if;
  if v_genre = 'chambres' or v_gage is not null then
    update public.resultats set enjeu = jsonb_strip_nulls(jsonb_build_object('genre', v_genre, 'gage', v_gage)) where id = p.resultat_id;
  end if;
  if p.etat #>> '{tournoi,id}' is not null then
    begin
      perform public.lier_tournoi(p.resultat_id, (p.etat #>> '{tournoi,id}')::uuid, p.etat #>> '{tournoi,match}');
    exception when raise_exception or invalid_text_representation then null;
    end;
  end if;
  if p.etat #>> '{epreuve,id}' is not null then
    begin
      perform public.lier_epreuve(p.resultat_id, (p.etat #>> '{epreuve,id}')::uuid);
    exception when raise_exception or invalid_text_representation then null;
    end;
  end if;
  update public.parties set statut = 'finie', resultat_id = p.resultat_id, maj_le = now() where id = p_partie;
  return p.resultat_id;
end;
$$;

-- ---------- Export : comme en 21, avec les olympiades, et qui parie ----------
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
                         'epreuves', (select coalesce(jsonb_agg(jsonb_build_object('nom', e.nom, 'note', e.note, 'genre', e.genre, 'double', e.compte_double,
                                        'resultat_id', e.resultat_id, 'classement', e.classement) order by e.ordre), '[]')
                                      from public.epreuves e where e.olympiade_id = o.id)) order by o.debut), '[]')
                       from public.olympiades o where o.groupe_id = g.id),
        'mes_notes', (select coalesce(jsonb_agg(jsonb_build_object('texte', n.texte, 'photo', n.photo_chemin, 'cree_le', n.cree_le) order by n.cree_le), '[]')
                      from public.notes_partie n where n.groupe_id = g.id and n.auteur = (select auth.uid()))
      ) order by g.cree_le)
      from public.groupes g where public.est_membre(g.id)), '[]'::jsonb)
  )
  where auth.uid() is not null
$$;

-- ---------- Droits ----------
revoke execute on function public.joueurs_en_olympiade(), public.exiger_membre(uuid), public.verifier_equipes(uuid, uuid[], jsonb), public.lier_epreuve(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.enregistrer_olympiade(uuid, uuid, text, date, date, uuid[], jsonb), public.clore_olympiade(uuid, boolean), public.supprimer_olympiade(uuid),
  public.enregistrer_epreuve(uuid, uuid, text, text, uuid, text, boolean), public.deplacer_epreuve(uuid, int), public.retirer_epreuve(uuid), public.noter_epreuve(uuid, jsonb) from public, anon;
grant execute on function public.enregistrer_olympiade(uuid, uuid, text, date, date, uuid[], jsonb), public.clore_olympiade(uuid, boolean), public.supprimer_olympiade(uuid),
  public.enregistrer_epreuve(uuid, uuid, text, text, uuid, text, boolean), public.deplacer_epreuve(uuid, int), public.retirer_epreuve(uuid), public.noter_epreuve(uuid, jsonb) to authenticated;

insert into public.migrations_appliquees (fichier) values ('27_olympiades.sql')
  on conflict (fichier) do update set applique_le = now();
