-- 21_tournois.sql : tournois, et longues parties à reprendre (notes et photos du plateau). À coller après 20. Rejouable sans risque.
-- Règles :
--   * un tournoi garde ses camps dans l'ordre du tirage ; l'app en déduit les matchs, toujours de la même façon ;
--   * chaque match du tournoi est un résultat ordinaire (confirmation, Elo, titres), rattaché par sa place dans le tableau ;
--   * le classement et le tableau se lisent dans ces résultats : corriger un match corrige le tournoi ;
--   * sur une partie en pause, chacun laisse un mot ou une photo, et n'efface que les siens.

-- ---------- Tournois ----------
create table if not exists public.tournois (
  id            uuid primary key default gen_random_uuid(),
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  discipline_id uuid not null references public.disciplines (id) on delete cascade,
  formule       text not null check (formule in ('arbre', 'championnat', 'finale')),
  camps         jsonb not null check (jsonb_typeof(camps) = 'array'),
  cree_par      uuid references auth.users (id) on delete set null,
  cree_le       timestamptz not null default now()
);
create index if not exists tournois_groupe on public.tournois (groupe_id, cree_le desc);
alter table public.tournois enable row level security;
drop policy if exists tournois_lecture on public.tournois;
create policy tournois_lecture on public.tournois for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.tournois from anon, public, authenticated;
grant select on public.tournois to authenticated;

-- Place du match : 'p-<tour>-<numéro>' en championnat, 'a-<tour>-<numéro>' dans le tableau.
alter table public.resultats add column if not exists tournoi_id uuid references public.tournois (id) on delete set null;
alter table public.resultats add column if not exists tournoi_match text;
create unique index if not exists resultats_tournoi on public.resultats (tournoi_id, tournoi_match) where tournoi_id is not null;

create or replace function public.creer_tournoi(p_groupe uuid, p_discipline uuid, p_formule text, p_camps jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_nb int;
  v_joueurs text[];
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if not exists (select 1 from public.disciplines where id = p_discipline and groupe_id = p_groupe and mode = 'match' and not archivee) then raise exception 'tournoi_invalide'; end if;
  if p_camps is null or jsonb_typeof(p_camps) <> 'array' or p_formule not in ('arbre', 'championnat', 'finale') then raise exception 'tournoi_invalide'; end if;
  v_nb := jsonb_array_length(p_camps);
  if v_nb < 3 or v_nb > (case when p_formule = 'arbre' then 16 else 10 end) then raise exception 'tournoi_taille'; end if;
  if exists (select 1 from jsonb_array_elements(p_camps) c where case when jsonb_typeof(c) = 'array' then jsonb_array_length(c) not between 1 and 6 else true end) then raise exception 'tournoi_invalide'; end if;
  select array_agg(j) into v_joueurs from jsonb_array_elements(p_camps) c, jsonb_array_elements_text(c) j;
  if cardinality(v_joueurs) <> (select count(distinct j) from unnest(v_joueurs) j)
     or cardinality(v_joueurs) <> (select count(*) from public.v_joueurs x where x.groupe_id = p_groupe and x.actif and x.id::text = any (v_joueurs)) then
    raise exception 'tournoi_invalide';
  end if;
  if (select count(*) from public.tournois where groupe_id = p_groupe and cree_le > now() - interval '1 day') >= 20 then raise exception 'trop_de_tournois'; end if;
  insert into public.tournois (groupe_id, discipline_id, formule, camps, cree_par) values (p_groupe, p_discipline, p_formule, p_camps, auth.uid()) returning id into v_id;
  return v_id;
end;
$$;

-- Les matchs déjà joués restent, comme des matchs ordinaires.
create or replace function public.supprimer_tournoi(p_tournoi uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.tournois where id = p_tournoi and public.est_membre(groupe_id) and (cree_par = auth.uid() or public.est_proprietaire(groupe_id));
  if not found then raise exception 'tournoi_refuse'; end if;
end;
$$;

-- Rattache un résultat à sa place. Une place se libère si son match a été annulé ou contesté, ou si un match du tableau s'est fini à égalité.
create or replace function public.lier_tournoi(p_resultat uuid, p_tournoi uuid, p_match text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  t public.tournois;
  r public.resultats;
begin
  select * into t from public.tournois where id = p_tournoi for update;
  if not found or not public.est_membre(t.groupe_id) then raise exception 'pas_membre'; end if;
  select * into r from public.resultats where id = p_resultat;
  if not found or r.groupe_id <> t.groupe_id or r.discipline_id <> t.discipline_id or r.saisi_par is distinct from auth.uid() or r.statut = 'annule'
     or r.tournoi_id is not null or p_match is null or p_match !~ '^[pa]-[0-9]{1,2}-[0-9]{1,2}$' then
    raise exception 'tournoi_invalide';
  end if;
  -- Les deux côtés du match sont bien deux camps du tournoi.
  if (select count(*) from public.camps where resultat_id = r.id) <> 2 or exists (
    select 1 from public.camps c where c.resultat_id = r.id and not exists (
      select 1 from jsonb_array_elements(t.camps) x
      where (select array_agg(j order by j) from jsonb_array_elements_text(x) j) = (select array_agg(cj.joueur_id::text order by cj.joueur_id::text) from public.camp_joueurs cj where cj.camp_id = c.id))) then
    raise exception 'tournoi_invalide';
  end if;
  update public.resultats x set tournoi_id = null, tournoi_match = null
    where x.tournoi_id = p_tournoi and x.tournoi_match = p_match
      and (x.statut in ('annule', 'conteste') or (p_match like 'a-%' and not exists (select 1 from public.camps c where c.resultat_id = x.id and c.rang > 1)));
  if exists (select 1 from public.resultats where tournoi_id = p_tournoi and tournoi_match = p_match) then raise exception 'match_deja_joue'; end if;
  update public.resultats set tournoi_id = p_tournoi, tournoi_match = p_match where id = p_resultat;
end;
$$;

-- Un joueur inscrit dans un tournoi ne disparaît pas en prenant un autre profil.
create or replace function public.joueurs_en_tournoi()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.groupes where id = old.groupe_id)
     and exists (select 1 from public.tournois where groupe_id = old.groupe_id and camps::text like '%' || old.id || '%') then
    raise exception 'deja_joue';
  end if;
  return old;
end;
$$;
drop trigger if exists joueurs_en_tournoi on public.joueurs;
create trigger joueurs_en_tournoi before delete on public.joueurs for each row execute function public.joueurs_en_tournoi();

-- ---------- Longues parties : un mot, une photo du plateau ----------
create table if not exists public.notes_partie (
  id           uuid primary key default gen_random_uuid(),
  groupe_id    uuid not null references public.groupes (id) on delete cascade,
  partie_id    uuid not null references public.parties (id) on delete cascade,
  auteur       uuid not null references auth.users (id) on delete cascade,
  texte        text check (char_length(texte) between 1 and 280),
  photo_chemin text unique,
  cree_le      timestamptz not null default now(),
  check (texte is not null or photo_chemin is not null)
);
create index if not exists notes_partie_partie on public.notes_partie (partie_id, cree_le desc);
alter table public.notes_partie enable row level security;
drop policy if exists notes_partie_lecture on public.notes_partie;
create policy notes_partie_lecture on public.notes_partie for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.notes_partie from anon, public, authenticated;
grant select on public.notes_partie to authenticated;

create or replace function public.noter_partie(p_partie uuid, p_texte text, p_photo text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  p public.parties;
  v_id uuid;
  v_texte text := nullif(btrim(left(coalesce(p_texte, ''), 280)), '');
begin
  select * into p from public.parties where id = p_partie for update;
  if not found or not public.est_membre(p.groupe_id) then raise exception 'pas_membre'; end if;
  if p.statut <> 'en_cours' then raise exception 'partie_modifiee'; end if;
  if v_texte is null and p_photo is null then raise exception 'note_vide'; end if;
  if p_photo is not null and not public.preuve_valable(p.groupe_id, p_photo) then raise exception 'preuve_invalide'; end if;
  if (select count(*) from public.notes_partie where partie_id = p_partie) >= 20 then raise exception 'trop_de_notes'; end if;
  insert into public.notes_partie (groupe_id, partie_id, auteur, texte, photo_chemin) values (p.groupe_id, p_partie, auth.uid(), v_texte, p_photo) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.retirer_note(p_note uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notes_partie where id = p_note and auteur = auth.uid() and public.est_membre(groupe_id);
  if not found then raise exception 'note_refusee'; end if;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['tournois', 'notes_partie'] loop
    execute format('drop trigger if exists aa_groupe_archive on public.%I', t);
    execute format('create trigger aa_groupe_archive before insert on public.%I for each row execute function public.refuser_si_archive()', t);
  end loop;
end $$;

-- Une partie sans nouvelle est abandonnée après 7 jours ; après 90 jours si quelqu'un y a laissé une note ou une photo.
create or replace function public.ouvrir_partie(p_groupe uuid, p_etat jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  perform 1 from public.groupes where id = p_groupe for update;
  update public.parties p set statut = 'abandonnee'
    where p.groupe_id = p_groupe and p.statut = 'en_cours' and p.maj_le < now() - interval '7 days'
      and (p.maj_le < now() - interval '90 days' or not exists (select 1 from public.notes_partie n where n.partie_id = p.id));
  if (select count(*) from public.parties where groupe_id = p_groupe and statut = 'en_cours') >= 20 then
    raise exception 'trop_de_parties';
  end if;
  insert into public.parties (groupe_id, etat, cree_par) values (p_groupe, p_etat, auth.uid()) returning id into v_id;
  return v_id;
end;
$$;

-- Comme en 20, et la partie d'un tournoi prend sa place dans le tableau. Place déjà prise : le match compte quand même, hors tournoi.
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
  update public.parties set statut = 'finie', resultat_id = p.resultat_id, maj_le = now() where id = p_partie;
  return p.resultat_id;
end;
$$;

-- ---------- Export : tout ce qui manquait (trails, photos, enjeux, annonces, gages, tournois, notes, objectifs de l'année) ----------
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
                      from public.objectifs o where o.groupe_id = g.id),
        'annonces', (select coalesce(jsonb_agg(jsonb_build_object(
                       'discipline_id', a.discipline_id, 'joueur_id', a.joueur_id, 'valeur', a.valeur, 'cree_le', a.cree_le, 'limite', a.limite, 'etat', a.etat) order by a.cree_le), '[]')
                     from public.v_annonces a where a.groupe_id = g.id),
        'gages', (select coalesce(jsonb_agg(i.texte order by i.cree_le), '[]') from public.idees_gages i where i.groupe_id = g.id),
        'tournois', (select coalesce(jsonb_agg(jsonb_build_object(
                       'id', t.id, 'discipline_id', t.discipline_id, 'formule', t.formule, 'camps', t.camps, 'cree_le', t.cree_le) order by t.cree_le), '[]')
                     from public.tournois t where t.groupe_id = g.id),
        'mes_notes', (select coalesce(jsonb_agg(jsonb_build_object('texte', n.texte, 'photo', n.photo_chemin, 'cree_le', n.cree_le) order by n.cree_le), '[]')
                      from public.notes_partie n where n.groupe_id = g.id and n.auteur = (select auth.uid()))
      ) order by g.cree_le)
      from public.groupes g where public.est_membre(g.id)), '[]'::jsonb)
  )
  where auth.uid() is not null
$$;

-- ---------- Droits ----------
revoke execute on function public.joueurs_en_tournoi() from public, anon, authenticated;
revoke execute on function public.creer_tournoi(uuid, uuid, text, jsonb), public.supprimer_tournoi(uuid), public.lier_tournoi(uuid, uuid, text),
  public.noter_partie(uuid, text, text), public.retirer_note(uuid) from public, anon;
grant execute on function public.creer_tournoi(uuid, uuid, text, jsonb), public.supprimer_tournoi(uuid), public.lier_tournoi(uuid, uuid, text),
  public.noter_partie(uuid, text, text), public.retirer_note(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('21_tournois.sql')
  on conflict (fichier) do update set applique_le = now();
