-- 28_concours.sql : concours avec un animateur (questions, réponses écrites dans l'app, correction, points). À coller après 27. Rejouable sans risque.
-- Règles :
--   * qui crée le concours l'anime : il ne joue pas, il est le seul à voir les bonnes réponses et celles des autres avant qu'elles soient révélées ;
--   * une question est cachée, ouverte (on répond), fermée (on corrige) puis révélée (tout le monde voit tout) ;
--   * les questions et les réponses ne se lisent que par lire_concours(), qui ne rend à chacun que ce qu'il a le droit de voir ;
--   * sans jeu ni olympiade, c'est une simple activité : le classement reste dans le concours ;
--   * sinon le classement devient un match ordinaire, ou prend sa place dans une olympiade. L'animateur ne joue pas : son verdict compte tout de suite.

create table if not exists public.concours (
  id            uuid primary key default gen_random_uuid(),
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  discipline_id uuid references public.disciplines (id) on delete set null,
  epreuve_id    uuid references public.epreuves (id) on delete set null,
  nom           text not null check (char_length(nom) between 2 and 40 and nom = btrim(nom)),
  anime_par     uuid references auth.users (id) on delete set null,
  ecrit         boolean not null default true, -- faux : on joue à voix haute, l'animateur donne seulement les points
  statut        text not null default 'prepare' check (statut in ('prepare', 'en_cours', 'fini')),
  resultat_id   uuid references public.resultats (id) on delete set null,
  cree_le       timestamptz not null default now(),
  fini_le       timestamptz
);
create index if not exists concours_groupe on public.concours (groupe_id, cree_le desc);

create table if not exists public.concours_camps (
  id          uuid primary key default gen_random_uuid(),
  concours_id uuid not null references public.concours (id) on delete cascade,
  groupe_id   uuid not null references public.groupes (id) on delete cascade,
  nom         text check (char_length(nom) between 1 and 30), -- vide : le nom des joueurs
  joueurs     uuid[] not null check (cardinality(joueurs) between 1 and 10),
  ordre       int not null
);
create index if not exists concours_camps_concours on public.concours_camps (concours_id, ordre);

create table if not exists public.concours_questions (
  id          uuid primary key default gen_random_uuid(),
  concours_id uuid not null references public.concours (id) on delete cascade,
  ordre       int not null,
  texte       text check (char_length(texte) between 1 and 200), -- vide : « N° 3 »
  reponse     text check (char_length(reponse) between 1 and 200),
  points      int not null default 2 check (points between 1 and 20),
  etat        text not null default 'cachee' check (etat in ('cachee', 'ouverte', 'fermee', 'revelee'))
);
create index if not exists concours_questions_concours on public.concours_questions (concours_id, ordre);

create table if not exists public.concours_reponses (
  question_id uuid not null references public.concours_questions (id) on delete cascade,
  camp_id     uuid not null references public.concours_camps (id) on delete cascade,
  texte       text not null default '' check (char_length(texte) <= 200),
  points      int check (points between 0 and 20), -- vide : pas encore corrigée
  par         uuid references auth.users (id) on delete set null,
  maj_le      timestamptz not null default now(),
  primary key (question_id, camp_id)
);
create index if not exists concours_reponses_camp on public.concours_reponses (camp_id);

-- Qui anime une épreuve d'olympiade ne la joue pas ; l'app lui donne sa propre moyenne (src/olympiades/calcul.js).
alter table public.epreuves add column if not exists animateur uuid; -- un joueur du groupe
drop function if exists public.enregistrer_epreuve(uuid, uuid, text, text, uuid, text, boolean);
create or replace function public.enregistrer_epreuve(p_olympiade uuid, p_epreuve uuid, p_nom text, p_note text, p_discipline uuid, p_genre text, p_double boolean, p_animateur uuid default null)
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
  if p_animateur is not null and not exists (select 1 from public.joueurs where id = p_animateur and groupe_id = o.groupe_id) then raise exception 'joueur_hors_groupe'; end if;
  if v_id is null then
    if (select count(*) from public.epreuves where olympiade_id = o.id) >= 50 then raise exception 'trop_d_epreuves'; end if;
    insert into public.epreuves (olympiade_id, groupe_id, nom, note, discipline_id, genre, compte_double, animateur, ordre)
      values (o.id, o.groupe_id, btrim(p_nom), v_note, p_discipline, p_genre, coalesce(p_double, false), p_animateur, (select coalesce(max(ordre), 0) + 1 from public.epreuves where olympiade_id = o.id))
      returning id into v_id;
  else
    select * into e from public.epreuves where id = v_id and olympiade_id = o.id for update;
    if not found then raise exception 'epreuve_disparue'; end if;
    if e.discipline_id is distinct from p_discipline and (e.classement is not null or exists (select 1 from public.resultats where id = e.resultat_id and statut <> 'annule')) then raise exception 'epreuve_notee'; end if;
    update public.epreuves set nom = btrim(p_nom), note = v_note, discipline_id = p_discipline, genre = p_genre, compte_double = coalesce(p_double, false), animateur = p_animateur,
      resultat_id = case when discipline_id is distinct from p_discipline then null else resultat_id end where id = v_id;
  end if;
  return v_id;
end;
$$;

alter table public.concours enable row level security;
alter table public.concours_camps enable row level security;
alter table public.concours_questions enable row level security;
alter table public.concours_reponses enable row level security;
drop policy if exists concours_lecture on public.concours;
create policy concours_lecture on public.concours for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists concours_camps_lecture on public.concours_camps;
create policy concours_camps_lecture on public.concours_camps for select to authenticated using (public.est_membre(groupe_id));
-- Questions et réponses : aucune lecture directe, même pour l'animateur.
revoke all on public.concours, public.concours_camps, public.concours_questions, public.concours_reponses from anon, public, authenticated;
grant select on public.concours, public.concours_camps to authenticated;

-- Le concours, verrouillé, si la personne l'anime et qu'il n'est pas fini.
create or replace function public.mon_concours(p_concours uuid)
returns public.concours language plpgsql security definer set search_path = '' as $$
declare c public.concours;
begin
  select * into c from public.concours where id = p_concours for update;
  if not found then raise exception 'concours_disparu'; end if;
  perform public.exiger_membre(c.groupe_id);
  if c.anime_par is distinct from auth.uid() then raise exception 'concours_animateur'; end if;
  if c.statut = 'fini' then raise exception 'concours_fini'; end if;
  return c;
end;
$$;

-- ---------- Préparer ----------
-- p_camps : [{ "id" (si déjà inscrit), "nom", "joueurs": [uuid…] }]. Un camp gardé garde ses réponses ; absent de la liste, il part avec elles.
create or replace function public.enregistrer_concours(p_groupe uuid, p_concours uuid, p_discipline uuid, p_epreuve uuid, p_nom text, p_ecrit boolean, p_camps jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  c public.concours;
  e public.epreuves;
  v_moi uuid := public.mon_joueur(p_groupe);
  v_camp jsonb;
  v_ids uuid[];
  v_tous uuid[] := '{}';
  v_gardes uuid[] := '{}';
  v_id uuid;
  v_ordre int := 0;
begin
  perform public.exiger_membre(p_groupe);
  if p_concours is null then
    if p_epreuve is not null then
      select * into e from public.epreuves where id = p_epreuve and groupe_id = p_groupe;
      if not found then raise exception 'epreuve_disparue'; end if;
      if exists (select 1 from public.concours where epreuve_id = p_epreuve and statut <> 'fini') then raise exception 'concours_deja_prepare'; end if;
      p_discipline := e.discipline_id;
    end if;
    if p_discipline is not null and not exists (select 1 from public.disciplines where id = p_discipline and groupe_id = p_groupe and mode = 'match' and not archivee) then
      raise exception 'discipline_invalide';
    end if;
    if (select count(*) from public.concours where groupe_id = p_groupe and cree_le > now() - interval '1 day') >= 20 then raise exception 'trop_de_concours'; end if;
    insert into public.concours (groupe_id, discipline_id, epreuve_id, nom, ecrit, anime_par) values (p_groupe, p_discipline, p_epreuve, btrim(p_nom), p_ecrit, auth.uid()) returning * into c;
    update public.epreuves set animateur = v_moi where id = p_epreuve;
  else
    c := public.mon_concours(p_concours);
    if c.groupe_id <> p_groupe then raise exception 'concours_disparu'; end if;
    update public.concours set nom = btrim(p_nom), ecrit = p_ecrit where id = c.id;
  end if;

  if jsonb_typeof(p_camps) is distinct from 'array' then raise exception 'camps_invalides'; end if;
  if jsonb_array_length(p_camps) not between 2 and 20 then raise exception 'nombre_de_camps'; end if;
  for v_camp in select value from jsonb_array_elements(p_camps) loop
    v_ordre := v_ordre + 1;
    select array_agg(x::uuid) into v_ids from jsonb_array_elements_text(v_camp -> 'joueurs') x;
    if v_ids is null or cardinality(v_ids) > 10 then raise exception 'camp_vide_ou_trop_grand'; end if;
    if v_moi = any (v_ids) then raise exception 'concours_animateur_joue'; end if;
    if v_tous && v_ids or cardinality(v_ids) <> (select count(distinct x) from unnest(v_ids) x) then raise exception 'joueur_en_double'; end if;
    v_tous := v_tous || v_ids;
    if (select count(*) from public.joueurs j where j.id = any (v_ids) and j.groupe_id = p_groupe) <> cardinality(v_ids) then raise exception 'joueur_hors_groupe'; end if;
    update public.concours_camps set nom = nullif(btrim(v_camp ->> 'nom'), ''), joueurs = v_ids, ordre = v_ordre
      where id = (v_camp ->> 'id')::uuid and concours_id = c.id returning id into v_id;
    if not found then
      insert into public.concours_camps (concours_id, groupe_id, nom, joueurs, ordre) values (c.id, p_groupe, nullif(btrim(v_camp ->> 'nom'), ''), v_ids, v_ordre) returning id into v_id;
    end if;
    v_gardes := v_gardes || v_id;
  end loop;
  delete from public.concours_camps where concours_id = c.id and id <> all (v_gardes);
  return c.id;
end;
$$;

-- Ajouter des questions à la fin : [{ "texte", "reponse", "points" }], tout facultatif.
create or replace function public.ajouter_questions(p_concours uuid, p_questions jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  c public.concours;
  v_nb int;
begin
  c := public.mon_concours(p_concours);
  if jsonb_typeof(p_questions) is distinct from 'array' or jsonb_array_length(p_questions) = 0 then raise exception 'question_invalide'; end if;
  select count(*) into v_nb from public.concours_questions where concours_id = c.id;
  if v_nb + jsonb_array_length(p_questions) > 100 then raise exception 'trop_de_questions'; end if;
  insert into public.concours_questions (concours_id, ordre, texte, reponse, points)
    select c.id, coalesce((select max(ordre) from public.concours_questions where concours_id = c.id), 0) + n,
           nullif(btrim(q ->> 'texte'), ''), nullif(btrim(q ->> 'reponse'), ''), coalesce((q ->> 'points')::int, 2)
    from jsonb_array_elements(p_questions) with ordinality t(q, n);
end;
$$;

-- Changer une question. Moins de points : les réponses déjà corrigées sont ramenées au nouveau maximum.
create or replace function public.changer_question(p_question uuid, p_texte text, p_reponse text, p_points int)
returns void language plpgsql security definer set search_path = '' as $$
declare q public.concours_questions;
begin
  select * into q from public.concours_questions where id = p_question;
  if not found then raise exception 'question_disparue'; end if;
  perform public.mon_concours(q.concours_id);
  update public.concours_questions set texte = nullif(btrim(p_texte), ''), reponse = nullif(btrim(p_reponse), ''), points = p_points where id = q.id;
  update public.concours_reponses set points = p_points where question_id = q.id and points > p_points;
end;
$$;

create or replace function public.deplacer_question(p_question uuid, p_sens int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  q public.concours_questions;
  v public.concours_questions;
begin
  select * into q from public.concours_questions where id = p_question;
  if not found then raise exception 'question_disparue'; end if;
  perform public.mon_concours(q.concours_id);
  if p_sens < 0 then
    select * into v from public.concours_questions where concours_id = q.concours_id and ordre < q.ordre order by ordre desc limit 1;
  else
    select * into v from public.concours_questions where concours_id = q.concours_id and ordre > q.ordre order by ordre limit 1;
  end if;
  if not found then return; end if;
  update public.concours_questions set ordre = v.ordre where id = q.id;
  update public.concours_questions set ordre = q.ordre where id = v.id;
end;
$$;

create or replace function public.retirer_question(p_question uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_concours uuid;
begin
  select concours_id into v_concours from public.concours_questions where id = p_question;
  if not found then raise exception 'question_disparue'; end if;
  perform public.mon_concours(v_concours);
  delete from public.concours_questions where id = p_question;
end;
$$;

-- ---------- Animer ----------
-- Ouvrir, fermer, révéler une ou plusieurs questions. Une question révélée ne se rouvre pas aux réponses : tout le monde les a vues.
create or replace function public.passer_questions(p_concours uuid, p_questions uuid[], p_etat text)
returns void language plpgsql security definer set search_path = '' as $$
declare c public.concours;
begin
  c := public.mon_concours(p_concours);
  if p_etat is null or p_etat not in ('ouverte', 'fermee', 'revelee')
     or (select count(*) from public.concours_questions where concours_id = c.id and id = any (p_questions)) <> coalesce(cardinality(p_questions), 0)
     or coalesce(cardinality(p_questions), 0) = 0
     or exists (select 1 from public.concours_questions where id = any (p_questions) and etat = 'revelee' and p_etat <> 'revelee') then raise exception 'question_invalide'; end if;
  update public.concours_questions set etat = p_etat where id = any (p_questions);
  if c.statut = 'prepare' then
    update public.concours set statut = 'en_cours' where id = c.id;
    perform public.notifier((select array_agg(distinct j.user_id) from public.concours_camps k join public.joueurs j on j.id = any (k.joueurs)
                             where k.concours_id = c.id and j.user_id is not null), 'Ça commence', c.nom || case when c.ecrit then ' : réponds dans l’app.' else ' : suis les points dans l’app.' end, auth.uid());
  end if;
end;
$$;

-- p_points : { camp: points, ou null pour effacer la correction }. On peut aussi donner des points à qui a répondu à voix haute.
create or replace function public.noter_reponses(p_question uuid, p_points jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  q public.concours_questions;
  x record;
begin
  select * into q from public.concours_questions where id = p_question;
  if not found then raise exception 'question_disparue'; end if;
  perform public.mon_concours(q.concours_id);
  if q.etat = 'cachee' then raise exception 'question_invalide'; end if;
  for x in select key::uuid as camp, value::int as points from jsonb_each_text(p_points) loop
    if x.points not between 0 and q.points or not exists (select 1 from public.concours_camps where id = x.camp and concours_id = q.concours_id) then raise exception 'question_invalide'; end if;
    insert into public.concours_reponses (question_id, camp_id, points) values (q.id, x.camp, x.points)
      on conflict (question_id, camp_id) do update set points = excluded.points;
  end loop;
end;
$$;

-- Répondre : pour son camp, pour un camp où personne n'a de compte, ou l'animateur pour n'importe qui.
create or replace function public.repondre(p_question uuid, p_camp uuid, p_texte text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  q public.concours_questions;
  c public.concours;
  k public.concours_camps;
begin
  select * into q from public.concours_questions where id = p_question for share;
  if not found then raise exception 'question_disparue'; end if;
  select * into c from public.concours where id = q.concours_id;
  perform public.exiger_membre(c.groupe_id);
  select * into k from public.concours_camps where id = p_camp and concours_id = c.id;
  if not found then raise exception 'reponse_pour_un_autre'; end if;
  if c.anime_par is distinct from auth.uid() and not exists (select 1 from public.joueurs where id = any (k.joueurs) and user_id = auth.uid())
     and exists (select 1 from public.joueurs where id = any (k.joueurs) and user_id is not null) then raise exception 'reponse_pour_un_autre'; end if;
  if not c.ecrit or q.etat <> 'ouverte' or c.statut = 'fini' then raise exception 'question_fermee'; end if;
  insert into public.concours_reponses (question_id, camp_id, texte, par) values (q.id, k.id, left(btrim(coalesce(p_texte, '')), 200), auth.uid())
    on conflict (question_id, camp_id) do update set texte = excluded.texte, par = excluded.par, maj_le = now(),
      points = case when public.concours_reponses.texte = excluded.texte then public.concours_reponses.points end;
end;
$$;

-- Tout ce que la personne a le droit de voir, et rien d'autre.
create or replace function public.lire_concours(p_concours uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  c public.concours;
  v_anime boolean;
begin
  select * into c from public.concours where id = p_concours;
  if not found or not public.est_membre(c.groupe_id) then raise exception 'concours_disparu'; end if;
  v_anime := c.anime_par is not distinct from auth.uid();
  return jsonb_build_object(
    'id', c.id, 'nom', c.nom, 'ecrit', c.ecrit, 'statut', c.statut, 'anime', v_anime, 'anime_par', c.anime_par, 'discipline_id', c.discipline_id, 'epreuve_id', c.epreuve_id, 'resultat_id', c.resultat_id,
    'camps', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'nom', k.nom, 'joueurs', k.joueurs,
        'total', (select coalesce(sum(r.points), 0) from public.concours_reponses r join public.concours_questions q on q.id = r.question_id where r.camp_id = k.id and (v_anime or q.etat = 'revelee')),
        'a_moi', exists (select 1 from public.joueurs j where j.id = any (k.joueurs) and j.user_id = auth.uid()),
        'sans_compte', not exists (select 1 from public.joueurs j where j.id = any (k.joueurs) and j.user_id is not null)) order by k.ordre), '[]')
      from public.concours_camps k where k.concours_id = c.id),
    'questions', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'etat', q.etat, 'points', q.points,
        'texte', case when v_anime or q.etat <> 'cachee' then q.texte end,
        'reponse', case when v_anime or q.etat = 'revelee' then q.reponse end,
        'recus', (select coalesce(jsonb_agg(r.camp_id), '[]') from public.concours_reponses r where r.question_id = q.id and r.texte <> ''),
        'reponses', (select coalesce(jsonb_agg(jsonb_build_object('camp', r.camp_id, 'texte', r.texte, 'points', case when v_anime or q.etat = 'revelee' then r.points end)), '[]')
          from public.concours_reponses r where r.question_id = q.id and (v_anime or q.etat = 'revelee' or r.par = auth.uid()
            or exists (select 1 from public.concours_camps k join public.joueurs j on j.id = any (k.joueurs) where k.id = r.camp_id and j.user_id = auth.uid())))) order by q.ordre), '[]')
      from public.concours_questions q where q.concours_id = c.id));
end;
$$;

-- ---------- Finir ----------
create or replace function public.terminer_concours(p_concours uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  c public.concours;
  v_camps jsonb;
  v_resultat uuid;
begin
  c := public.mon_concours(p_concours);
  if not exists (select 1 from public.concours_questions where concours_id = c.id) then raise exception 'concours_vide'; end if;
  update public.concours_questions set etat = 'revelee' where concours_id = c.id;
  with totaux as (
    select k.id, k.joueurs, k.ordre, coalesce(sum(r.points), 0)::int as total
    from public.concours_camps k left join public.concours_reponses r on r.camp_id = k.id where k.concours_id = c.id group by k.id)
  select jsonb_agg(jsonb_build_object('joueurs', t.joueurs, 'rang', 1 + (select count(*) from totaux x where x.total > t.total), 'score', t.total) order by t.ordre) into v_camps from totaux t;
  if exists (select 1 from public.epreuves where id = c.epreuve_id) then
    v_resultat := public.noter_epreuve(c.epreuve_id, v_camps);
  elsif c.discipline_id is not null then
    v_resultat := public.saisir_resultat(c.groupe_id, c.discipline_id, v_camps);
  end if;
  -- Un animateur ne joue pas : personne n'a à confirmer. Un joueur peut toujours proposer une correction.
  update public.resultats set statut = 'confirme', auto = true, confirme_le = now() where id = v_resultat and statut = 'en_attente';
  if found then
    insert into public.change_log (groupe_id, resultat_id, par, action, apres) values (c.groupe_id, v_resultat, auth.uid(), 'confirmation', public.resultat_json(v_resultat));
  end if;
  update public.concours set statut = 'fini', fini_le = now(), resultat_id = v_resultat where id = c.id;
  return v_resultat;
end;
$$;

-- L'animateur ou le propriétaire du groupe. Le match déjà compté reste.
create or replace function public.supprimer_concours(p_concours uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare c public.concours;
begin
  select * into c from public.concours where id = p_concours for update;
  if not found then raise exception 'concours_disparu'; end if;
  perform public.exiger_membre(c.groupe_id);
  if c.anime_par is distinct from auth.uid() and not public.est_proprietaire(c.groupe_id) then raise exception 'concours_animateur'; end if;
  delete from public.concours where id = c.id;
end;
$$;

-- Un joueur inscrit à un concours ne s'efface pas, comme après un match.
create or replace function public.joueurs_en_concours()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.groupes where id = old.groupe_id)
     and exists (select 1 from public.concours_camps where groupe_id = old.groupe_id and old.id = any (joueurs)
                 union all select 1 from public.epreuves where groupe_id = old.groupe_id and animateur = old.id) then raise exception 'deja_joue'; end if;
  return old;
end;
$$;
drop trigger if exists joueurs_en_concours on public.joueurs;
create trigger joueurs_en_concours before delete on public.joueurs for each row execute function public.joueurs_en_concours();

-- ---------- Export : les concours que j'ai animés, et mes réponses ----------
-- Questions et réponses n'ont pas de lecture directe : cette fonction ne rend que celles de la personne.
create or replace function public.mes_concours(p_groupe uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nom', c.nom, 'cree_le', c.cree_le, 'anime_par_moi', c.anime_par = auth.uid(),
    'questions', case when c.anime_par = auth.uid() then (select jsonb_agg(jsonb_build_object('texte', q.texte, 'reponse', q.reponse, 'points', q.points) order by q.ordre) from public.concours_questions q where q.concours_id = c.id) end,
    'mes_reponses', (select jsonb_agg(jsonb_build_object('question', q.texte, 'numero', q.ordre, 'texte', r.texte) order by q.ordre)
                     from public.concours_reponses r join public.concours_questions q on q.id = r.question_id where q.concours_id = c.id and r.par = auth.uid())) order by c.cree_le), '[]')
  from public.concours c where c.groupe_id = p_groupe and public.est_membre(p_groupe)
$$;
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
        'mes_notes', (select coalesce(jsonb_agg(jsonb_build_object('texte', n.texte, 'photo', n.photo_chemin, 'cree_le', n.cree_le) order by n.cree_le), '[]')
                      from public.notes_partie n where n.groupe_id = g.id and n.auteur = (select auth.uid()))
      ) order by g.cree_le)
      from public.groupes g where public.est_membre(g.id)), '[]'::jsonb)
  )
  where auth.uid() is not null
$$;

-- ---------- Droits ----------
revoke execute on function public.mon_concours(uuid), public.joueurs_en_concours() from public, anon, authenticated;
revoke execute on function public.enregistrer_concours(uuid, uuid, uuid, uuid, text, boolean, jsonb), public.ajouter_questions(uuid, jsonb), public.changer_question(uuid, text, text, int),
  public.deplacer_question(uuid, int), public.retirer_question(uuid), public.passer_questions(uuid, uuid[], text), public.noter_reponses(uuid, jsonb), public.repondre(uuid, uuid, text),
  public.lire_concours(uuid), public.terminer_concours(uuid), public.supprimer_concours(uuid), public.mes_concours(uuid),
  public.enregistrer_epreuve(uuid, uuid, text, text, uuid, text, boolean, uuid) from public, anon;
grant execute on function public.enregistrer_concours(uuid, uuid, uuid, uuid, text, boolean, jsonb), public.ajouter_questions(uuid, jsonb), public.changer_question(uuid, text, text, int),
  public.deplacer_question(uuid, int), public.retirer_question(uuid), public.passer_questions(uuid, uuid[], text), public.noter_reponses(uuid, jsonb), public.repondre(uuid, uuid, text),
  public.lire_concours(uuid), public.terminer_concours(uuid), public.supprimer_concours(uuid), public.mes_concours(uuid),
  public.enregistrer_epreuve(uuid, uuid, text, text, uuid, text, boolean, uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('28_concours.sql')
  on conflict (fichier) do update set applique_le = now();
