-- 06_records.sql : performances, preuves (stockage privé), records, Mur des records. À coller après 05.
-- Rejouable sans risque.
-- Règles : une performance compte comme record seulement si elle est confirmée par un autre membre ET a une preuve.
-- L'historique des records se calcule depuis les performances (aucune table de records). Ex æquo : le premier saisi garde le record.
-- Un record ne rapporte aucun point au général.

-- ---------- Disciplines à la performance ----------
alter table public.disciplines add column if not exists mode text not null default 'match';
alter table public.disciplines add column if not exists unite text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'disciplines_mode_unite') then
    alter table public.disciplines add constraint disciplines_mode_unite check (
      (mode = 'match' and unite is null) or (mode = 'performance' and unite in ('temps', 'points')));
  end if;
end $$;
-- temps : le plus petit gagne (secondes) ; points : le plus grand gagne.
grant insert (groupe_id, nom, score_victoire, mode, unite) on public.disciplines to authenticated;

-- ---------- Performances ----------
create table if not exists public.performances (
  id            uuid primary key default gen_random_uuid(),
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  discipline_id uuid not null references public.disciplines (id) on delete restrict,
  joueur_id     uuid not null references public.joueurs (id) on delete restrict,
  valeur        numeric(14, 3) not null check (valeur >= 0),
  realise_le    timestamptz not null default now(),
  saisi_par     uuid references auth.users (id) on delete set null,
  saisi_le      timestamptz not null default now(),
  statut        text not null default 'en_attente' check (statut in ('en_attente', 'confirme', 'conteste', 'annule')),
  confirme_par  uuid references auth.users (id) on delete set null,
  confirme_le   timestamptz,
  motif         text check (char_length(motif) <= 200),
  preuve_chemin text unique,
  preuve_par    uuid references auth.users (id) on delete set null
);
create index if not exists performances_groupe on public.performances (groupe_id, saisi_le desc);

alter table public.performances enable row level security;
drop policy if exists performances_lecture on public.performances;
create policy performances_lecture on public.performances for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.performances from anon, public, authenticated;
grant select on public.performances to authenticated;

-- ---------- Stockage des preuves : bucket privé, dossier = identifiant du groupe ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('preuves', 'preuves', false, 3145728, array['image/jpeg'])
  on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

-- Membre du groupe dont le dossier porte l'identifiant (faux si le dossier n'est pas un identifiant).
create or replace function public.est_membre_dossier(p_nom text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  return public.est_membre(split_part(p_nom, '/', 1)::uuid);
exception when invalid_text_representation then
  return false;
end;
$$;
revoke execute on function public.est_membre_dossier(text) from public, anon;
grant execute on function public.est_membre_dossier(text) to authenticated;

drop policy if exists preuves_lecture on storage.objects;
create policy preuves_lecture on storage.objects for select to authenticated
  using (bucket_id = 'preuves' and public.est_membre_dossier(name));
drop policy if exists preuves_envoi on storage.objects;
create policy preuves_envoi on storage.objects for insert to authenticated
  with check (bucket_id = 'preuves' and public.est_membre_dossier(name));
drop policy if exists preuves_suppression on storage.objects;
create policy preuves_suppression on storage.objects for delete to authenticated
  using (bucket_id = 'preuves' and owner_id = (select auth.uid())::text);

-- Le fichier existe, est dans le dossier du groupe et a été envoyé par la personne connectée.
create or replace function public.preuve_valable(p_groupe uuid, p_chemin text)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_chemin is not null and split_part(p_chemin, '/', 1) = p_groupe::text and exists (
    select 1 from storage.objects o
    where o.bucket_id = 'preuves' and o.name = p_chemin and o.owner_id = (select auth.uid())::text)
$$;
revoke execute on function public.preuve_valable(uuid, text) from public, anon, authenticated;

-- Peut confirmer ou contester : membre actif, ni l'auteur de la saisie, ni la personne qui a réalisé la performance.
create or replace function public.peut_confirmer_perf(p_perf uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.performances p join public.joueurs j on j.id = p.joueur_id
    where p.id = p_perf and public.est_membre(p.groupe_id)
      and p.saisi_par is distinct from (select auth.uid()) and j.user_id is distinct from (select auth.uid()))
$$;
revoke execute on function public.peut_confirmer_perf(uuid) from public, anon;
grant execute on function public.peut_confirmer_perf(uuid) to authenticated;

-- ---------- Actions ----------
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
  return v_id;
end;
$$;

create or replace function public.ajouter_preuve(p_perf uuid, p_chemin text)
returns void language plpgsql security definer set search_path = '' as $$
declare p public.performances;
begin
  select * into p from public.performances where id = p_perf for update;
  if not found or not public.est_membre(p.groupe_id) then raise exception 'pas_membre'; end if;
  if p.preuve_chemin is not null then raise exception 'preuve_deja_la'; end if;
  if p.saisi_par is distinct from auth.uid()
     and not exists (select 1 from public.joueurs j where j.id = p.joueur_id and j.user_id = auth.uid()) then
    raise exception 'preuve_refusee';
  end if;
  if not public.preuve_valable(p.groupe_id, p_chemin) then raise exception 'preuve_invalide'; end if;
  update public.performances set preuve_chemin = p_chemin, preuve_par = auth.uid() where id = p_perf;
end;
$$;

-- Après suppression du fichier par l'API Storage (l'auteur de la preuve seulement).
create or replace function public.retirer_preuve(p_perf uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.performances set preuve_chemin = null, preuve_par = null
    where id = p_perf and preuve_par = auth.uid() and public.est_membre(groupe_id);
  if not found then raise exception 'preuve_refusee'; end if;
end;
$$;

create or replace function public.confirmer_performance(p_perf uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.peut_confirmer_perf(p_perf) then raise exception 'confirmation_refusee'; end if;
  update public.performances set statut = 'confirme', confirme_par = auth.uid(), confirme_le = now(), motif = null
    where id = p_perf and statut = 'en_attente';
  if not found then raise exception 'pas_en_attente'; end if;
end;
$$;

create or replace function public.contester_performance(p_perf uuid, p_motif text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.peut_confirmer_perf(p_perf) then raise exception 'contestation_refusee'; end if;
  update public.performances set statut = 'conteste', motif = nullif(btrim(left(p_motif, 200)), '')
    where id = p_perf and statut = 'en_attente';
  if not found then raise exception 'pas_en_attente'; end if;
end;
$$;

create or replace function public.annuler_performance(p_perf uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.performances set statut = 'annule'
    where id = p_perf and saisi_par = auth.uid() and statut in ('en_attente', 'conteste') and public.est_membre(groupe_id);
  if not found then raise exception 'annulation_refusee'; end if;
end;
$$;

revoke execute on function public.saisir_performance(uuid, uuid, uuid, numeric, timestamptz, text), public.ajouter_preuve(uuid, text),
  public.retirer_preuve(uuid), public.confirmer_performance(uuid), public.contester_performance(uuid, text),
  public.annuler_performance(uuid) from public, anon;
grant execute on function public.saisir_performance(uuid, uuid, uuid, numeric, timestamptz, text), public.ajouter_preuve(uuid, text),
  public.retirer_preuve(uuid), public.confirmer_performance(uuid), public.contester_performance(uuid, text),
  public.annuler_performance(uuid) to authenticated;

-- Une saisie de match refuse une discipline à la performance.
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
  return v_id;
end;
$$;

-- ---------- Vues du Mur des records ----------
-- Historique : chaque performance (confirmée, avec preuve) qui a battu le record de l'époque, dans l'ordre de saisie.
create or replace view public.v_records_historique with (security_invoker = on) as
  with p as (
    select pf.id, pf.groupe_id, pf.discipline_id, pf.joueur_id, pf.valeur, pf.realise_le, pf.saisi_le, d.unite,
           case when d.unite = 'temps' then pf.valeur else -pf.valeur end as cle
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

-- Champions des saisons terminées : premier du général (somme des variations, 3 résultats au moins).
create or replace view public.v_champions with (security_invoker = on) as
  with s as (
    select v.groupe_id, v.joueur_id, date_trunc('quarter', v.joue_le at time zone 'Europe/Paris') as saison,
           sum(v.delta) as total, count(*) as nb
    from public.elo_variations v group by 1, 2, 3
  ), c as (
    select s.*, rank() over (partition by s.groupe_id, s.saison order by s.total desc) as rang from s where s.nb >= 3
  )
  select c.groupe_id, c.saison::date as saison, c.joueur_id, j.nom, c.total
  from c join public.v_joueurs j on j.id = c.joueur_id
  where c.rang = 1 and c.saison < date_trunc('quarter', now() at time zone 'Europe/Paris');

revoke all on public.v_records_historique, public.v_champions from anon, public;
grant select on public.v_records_historique, public.v_champions to authenticated;

insert into public.migrations_appliquees (fichier) values ('06_records.sql')
  on conflict (fichier) do update set applique_le = now();
