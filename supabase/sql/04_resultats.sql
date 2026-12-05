-- 04_resultats.sql : disciplines, résultats, camps, confirmation, contestation, correction, journal.
-- À coller après 03. Rejouable sans risque.
-- Un résultat saisi reste « en_attente » jusqu'à confirmation par un adversaire ; jamais validé tout seul.

-- ---------- Tables ----------
create table if not exists public.disciplines (
  id             uuid primary key default gen_random_uuid(),
  groupe_id      uuid not null references public.groupes (id) on delete cascade,
  nom            text not null check (char_length(nom) between 2 and 30 and nom = btrim(nom)),
  score_victoire int check (score_victoire between 1 and 1000), -- score fixe du gagnant (babyfoot : 10), sinon vide
  archivee       boolean not null default false,
  cree_le        timestamptz not null default now(),
  unique (groupe_id, nom)
);

create table if not exists public.resultats (
  id            uuid primary key default gen_random_uuid(),
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  discipline_id uuid not null references public.disciplines (id) on delete restrict,
  statut        text not null default 'en_attente' check (statut in ('en_attente', 'confirme', 'conteste', 'annule')),
  saisi_par     uuid references auth.users (id) on delete set null,
  saisi_le      timestamptz not null default now(),
  joue_le       timestamptz not null default now(),
  confirme_par  uuid references auth.users (id) on delete set null,
  confirme_le   timestamptz,
  motif         text check (char_length(motif) <= 200),
  version       int not null default 1
);
create index if not exists resultats_groupe on public.resultats (groupe_id, joue_le desc);

-- Un camp = une équipe (ou un joueur seul). rang 1 = vainqueur ; même rang = égalité.
create table if not exists public.camps (
  id          uuid primary key default gen_random_uuid(),
  resultat_id uuid not null references public.resultats (id) on delete cascade,
  groupe_id   uuid not null references public.groupes (id) on delete cascade,
  numero      int not null check (numero between 1 and 8),
  rang        int not null check (rang between 1 and 8),
  score       int check (score between 0 and 100000),
  cle         text not null, -- identifiants des joueurs triés, joints par « + » (Elo des paires)
  unique (resultat_id, numero)
);

create table if not exists public.camp_joueurs (
  camp_id     uuid not null references public.camps (id) on delete cascade,
  resultat_id uuid not null references public.resultats (id) on delete cascade,
  groupe_id   uuid not null references public.groupes (id) on delete cascade,
  joueur_id   uuid not null references public.joueurs (id) on delete restrict,
  primary key (camp_id, joueur_id),
  unique (resultat_id, joueur_id)
);
create index if not exists camp_joueurs_joueur on public.camp_joueurs (joueur_id);

create table if not exists public.change_log (
  id          bigint generated always as identity primary key,
  groupe_id   uuid not null references public.groupes (id) on delete cascade,
  resultat_id uuid references public.resultats (id) on delete cascade,
  par         uuid references auth.users (id) on delete set null,
  action      text not null check (action in ('saisie', 'confirmation', 'contestation', 'correction', 'annulation')),
  avant       jsonb,
  apres       jsonb,
  le          timestamptz not null default now()
);
create index if not exists change_log_resultat on public.change_log (resultat_id);

-- ---------- RLS : lecture par les membres actifs du groupe ----------
alter table public.disciplines enable row level security;
alter table public.resultats enable row level security;
alter table public.camps enable row level security;
alter table public.camp_joueurs enable row level security;
alter table public.change_log enable row level security;

drop policy if exists disciplines_lecture on public.disciplines;
create policy disciplines_lecture on public.disciplines for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists disciplines_ajout on public.disciplines;
create policy disciplines_ajout on public.disciplines for insert to authenticated with check (public.est_membre(groupe_id));
drop policy if exists disciplines_maj on public.disciplines;
create policy disciplines_maj on public.disciplines for update to authenticated
  using (public.est_membre(groupe_id)) with check (public.est_membre(groupe_id));

drop policy if exists resultats_lecture on public.resultats;
create policy resultats_lecture on public.resultats for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists camps_lecture on public.camps;
create policy camps_lecture on public.camps for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists camp_joueurs_lecture on public.camp_joueurs;
create policy camp_joueurs_lecture on public.camp_joueurs for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists change_log_lecture on public.change_log;
create policy change_log_lecture on public.change_log for select to authenticated using (public.est_membre(groupe_id));

revoke all on public.disciplines, public.resultats, public.camps, public.camp_joueurs, public.change_log from anon, public, authenticated;
grant select on public.disciplines, public.resultats, public.camps, public.camp_joueurs, public.change_log to authenticated;
grant insert (groupe_id, nom, score_victoire) on public.disciplines to authenticated;
grant update (nom, score_victoire, archivee) on public.disciplines to authenticated;

-- ---------- Disciplines de départ ----------
create or replace function public.disciplines_depart()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.disciplines (groupe_id, nom, score_victoire) values
    (new.id, 'Babyfoot', 10), (new.id, 'Ping-pong', null), (new.id, 'Fléchettes', null)
  on conflict (groupe_id, nom) do nothing;
  return new;
end;
$$;
revoke execute on function public.disciplines_depart() from public, anon, authenticated;
drop trigger if exists disciplines_depart on public.groupes;
create trigger disciplines_depart after insert on public.groupes for each row execute function public.disciplines_depart();

insert into public.disciplines (groupe_id, nom, score_victoire)
  select g.id, d.nom, d.sv from public.groupes g
  cross join (values ('Babyfoot', 10), ('Ping-pong', null::int), ('Fléchettes', null::int)) as d (nom, sv)
  on conflict (groupe_id, nom) do nothing;

-- ---------- Outils internes ----------
-- Photo d'un résultat pour le journal (avant / après).
create or replace function public.resultat_json(p_resultat uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'statut', r.statut, 'discipline_id', r.discipline_id, 'joue_le', r.joue_le, 'version', r.version,
    'camps', (select coalesce(jsonb_agg(jsonb_build_object(
        'rang', c.rang, 'score', c.score,
        'joueurs', (select jsonb_agg(cj.joueur_id order by cj.joueur_id) from public.camp_joueurs cj where cj.camp_id = c.id))
        order by c.numero), '[]'::jsonb)
      from public.camps c where c.resultat_id = r.id))
  from public.resultats r where r.id = p_resultat
$$;

-- Vérifie et écrit les camps d'un résultat. Format : [{"joueurs": [uuid…], "rang": 1, "score": 10|null}, …]
-- Mise à jour sur la clé (résultat, numéro) ; seuls les camps et joueurs disparus sont retirés.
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
  if v_nb < 2 or v_nb > 8 then raise exception 'nombre_de_camps'; end if;

  for v_camp in select value from jsonb_array_elements(p_camps) loop
    v_num := v_num + 1;
    select array_agg(x::uuid order by x::uuid) into v_ids from jsonb_array_elements_text(v_camp -> 'joueurs') as x;
    if v_ids is null or cardinality(v_ids) < 1 or cardinality(v_ids) > 6 then raise exception 'camp_vide_ou_trop_grand'; end if;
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

-- Joueur de la personne connectée dans ce résultat (null si elle n'y joue pas).
create or replace function public.mon_camp(p_resultat uuid, p_user uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select cj.camp_id from public.camp_joueurs cj join public.joueurs j on j.id = cj.joueur_id
  where cj.resultat_id = p_resultat and j.user_id = p_user
$$;

-- Peut confirmer ou contester : membre actif, joue dans le résultat, n'est pas l'auteur de la saisie
-- et n'est pas dans le camp de l'auteur.
create or replace function public.peut_confirmer(p_resultat uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  r public.resultats;
  v_moi uuid;
  v_auteur uuid;
begin
  select * into r from public.resultats where id = p_resultat;
  if not found or not public.est_membre(r.groupe_id) or r.saisi_par = auth.uid() then return false; end if;
  v_moi := public.mon_camp(p_resultat, auth.uid());
  if v_moi is null then return false; end if;
  v_auteur := public.mon_camp(p_resultat, r.saisi_par);
  return v_auteur is null or v_auteur <> v_moi;
end;
$$;

revoke execute on function public.resultat_json(uuid), public.ecrire_camps(uuid, uuid, jsonb), public.mon_camp(uuid, uuid)
  from public, anon, authenticated;
revoke execute on function public.peut_confirmer(uuid) from public, anon;
grant execute on function public.peut_confirmer(uuid) to authenticated;

-- ---------- Actions ----------
create or replace function public.saisir_resultat(p_groupe uuid, p_discipline uuid, p_camps jsonb, p_joue_le timestamptz default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if not exists (select 1 from public.disciplines where id = p_discipline and groupe_id = p_groupe and not archivee) then
    raise exception 'discipline_invalide';
  end if;
  insert into public.resultats (groupe_id, discipline_id, saisi_par, joue_le)
    values (p_groupe, p_discipline, auth.uid(), coalesce(least(p_joue_le, now()), now())) returning id into v_id;
  perform public.ecrire_camps(v_id, p_groupe, p_camps);
  insert into public.change_log (groupe_id, resultat_id, par, action, apres)
    values (p_groupe, v_id, auth.uid(), 'saisie', public.resultat_json(v_id));
  return v_id;
end;
$$;

create or replace function public.confirmer_resultat(p_resultat uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_groupe uuid;
begin
  if not public.peut_confirmer(p_resultat) then raise exception 'confirmation_refusee'; end if;
  update public.resultats set statut = 'confirme', confirme_par = auth.uid(), confirme_le = now(), motif = null
    where id = p_resultat and statut = 'en_attente' returning groupe_id into v_groupe;
  if v_groupe is null then raise exception 'pas_en_attente'; end if;
  insert into public.change_log (groupe_id, resultat_id, par, action, apres)
    values (v_groupe, p_resultat, auth.uid(), 'confirmation', public.resultat_json(p_resultat));
end;
$$;

create or replace function public.contester_resultat(p_resultat uuid, p_motif text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_groupe uuid;
begin
  if not public.peut_confirmer(p_resultat) then raise exception 'contestation_refusee'; end if;
  update public.resultats set statut = 'conteste', motif = nullif(btrim(left(p_motif, 200)), '')
    where id = p_resultat and statut = 'en_attente' returning groupe_id into v_groupe;
  if v_groupe is null then raise exception 'pas_en_attente'; end if;
  insert into public.change_log (groupe_id, resultat_id, par, action, apres)
    values (v_groupe, p_resultat, auth.uid(), 'contestation', public.resultat_json(p_resultat));
end;
$$;

-- Correction (en attente, contesté ou confirmé) par un participant ou l'auteur : retour en attente,
-- l'auteur de la correction devient l'auteur de la saisie, l'autre camp confirme à nouveau.
create or replace function public.corriger_resultat(p_resultat uuid, p_camps jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.resultats;
  v_avant jsonb;
begin
  select * into r from public.resultats where id = p_resultat for update;
  if not found or not public.est_membre(r.groupe_id) then raise exception 'correction_refusee'; end if;
  if r.statut = 'annule' then raise exception 'resultat_annule'; end if;
  if r.saisi_par is distinct from auth.uid() and public.mon_camp(p_resultat, auth.uid()) is null then
    raise exception 'correction_refusee';
  end if;
  v_avant := public.resultat_json(p_resultat);
  perform public.ecrire_camps(p_resultat, r.groupe_id, p_camps);
  update public.resultats set statut = 'en_attente', saisi_par = auth.uid(), saisi_le = now(),
    confirme_par = null, confirme_le = null, motif = null, version = version + 1
    where id = p_resultat;
  insert into public.change_log (groupe_id, resultat_id, par, action, avant, apres)
    values (r.groupe_id, p_resultat, auth.uid(), 'correction', v_avant, public.resultat_json(p_resultat));
end;
$$;

-- Annulation par l'auteur, tant que le résultat n'est pas confirmé. Rien n'est effacé.
create or replace function public.annuler_resultat(p_resultat uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_groupe uuid;
begin
  update public.resultats set statut = 'annule'
    where id = p_resultat and saisi_par = auth.uid() and statut in ('en_attente', 'conteste') and public.est_membre(groupe_id)
    returning groupe_id into v_groupe;
  if v_groupe is null then raise exception 'annulation_refusee'; end if;
  insert into public.change_log (groupe_id, resultat_id, par, action, apres)
    values (v_groupe, p_resultat, auth.uid(), 'annulation', public.resultat_json(p_resultat));
end;
$$;

revoke execute on function public.saisir_resultat(uuid, uuid, jsonb, timestamptz), public.confirmer_resultat(uuid),
  public.contester_resultat(uuid, text), public.corriger_resultat(uuid, jsonb), public.annuler_resultat(uuid) from public, anon;
grant execute on function public.saisir_resultat(uuid, uuid, jsonb, timestamptz), public.confirmer_resultat(uuid),
  public.contester_resultat(uuid, text), public.corriger_resultat(uuid, jsonb), public.annuler_resultat(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('04_resultats.sql')
  on conflict (fichier) do update set applique_le = now();
