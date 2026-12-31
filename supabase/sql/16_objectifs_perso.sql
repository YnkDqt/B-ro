-- 16_objectifs_perso.sql : objectifs perso de l'année, partagés ou non avec un groupe. À coller après 15. Rejouable sans risque.
-- Règles (demande de Ynk, 31/12/2026) :
--   * un objectif appartient à une personne et vaut pour une année ; elle choisit les groupes qui le voient, ainsi que son avancement ;
--   * genre « marque » : battre une valeur sur un record. L'avancement vient de ses performances de l'année, dans tous ses groupes ;
--   * genre « total » : un cumul (1 000 km, 12 livres), ou une seule fois (cible 1). La personne ajoute ce qu'elle fait ;
--   * il ne rapporte aucun point au classement.

create table if not exists public.objectifs_perso (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references auth.users (id) on delete cascade,
  annee    int not null check (annee between 2026 and 2100),
  genre    text not null check (genre in ('marque', 'total')),
  nom      text not null check (char_length(nom) between 2 and 40 and nom = btrim(nom)),
  cible    numeric(14, 3) not null check (cible > 0),
  unite    text not null check (unite in ('temps', 'points')),
  sens     text not null check (sens in ('min', 'max')),
  suffixe  text check (char_length(suffixe) between 1 and 10),
  cree_le  timestamptz not null default now(),
  check (genre = 'marque' or (unite = 'points' and sens = 'max'))
);
create index if not exists objectifs_perso_user on public.objectifs_perso (user_id, annee);

create table if not exists public.objectifs_perso_partages (
  objectif_id uuid not null references public.objectifs_perso (id) on delete cascade,
  groupe_id   uuid not null references public.groupes (id) on delete cascade,
  primary key (objectif_id, groupe_id)
);
create index if not exists objectifs_perso_partages_groupe on public.objectifs_perso_partages (groupe_id);
drop trigger if exists aa_groupe_archive on public.objectifs_perso_partages;
create trigger aa_groupe_archive before insert on public.objectifs_perso_partages for each row execute function public.refuser_si_archive();

create table if not exists public.objectifs_perso_avancees (
  id          bigint generated always as identity primary key,
  objectif_id uuid not null references public.objectifs_perso (id) on delete cascade,
  quantite    numeric(14, 3) not null check (quantite > 0),
  le          timestamptz not null default now()
);
create index if not exists objectifs_perso_avancees_objectif on public.objectifs_perso_avancees (objectif_id);

-- ---------- Qui voit quoi ----------
create or replace function public.est_mon_objectif(p_objectif uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.objectifs_perso where id = p_objectif and user_id = (select auth.uid()))
$$;
-- Le mien, ou celui d'un membre actif d'un de mes groupes qui l'y a partagé.
create or replace function public.voit_objectif(p_objectif uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.est_mon_objectif(p_objectif) or exists (
    select 1 from public.objectifs_perso_partages s
    join public.objectifs_perso o on o.id = s.objectif_id
    join public.membres m on m.groupe_id = s.groupe_id and m.user_id = o.user_id and m.statut = 'actif'
    where s.objectif_id = p_objectif and public.est_membre(s.groupe_id))
$$;
revoke execute on function public.est_mon_objectif(uuid), public.voit_objectif(uuid) from public, anon;
grant execute on function public.est_mon_objectif(uuid), public.voit_objectif(uuid) to authenticated;

alter table public.objectifs_perso enable row level security;
alter table public.objectifs_perso_partages enable row level security;
alter table public.objectifs_perso_avancees enable row level security;
drop policy if exists objectifs_perso_lecture on public.objectifs_perso;
create policy objectifs_perso_lecture on public.objectifs_perso for select to authenticated using (public.voit_objectif(id));
drop policy if exists objectifs_perso_partages_lecture on public.objectifs_perso_partages;
create policy objectifs_perso_partages_lecture on public.objectifs_perso_partages for select to authenticated
  using (public.est_mon_objectif(objectif_id) or public.est_membre(groupe_id));
drop policy if exists objectifs_perso_avancees_lecture on public.objectifs_perso_avancees;
create policy objectifs_perso_avancees_lecture on public.objectifs_perso_avancees for select to authenticated using (public.est_mon_objectif(objectif_id));
revoke all on public.objectifs_perso, public.objectifs_perso_partages, public.objectifs_perso_avancees from anon, public, authenticated;
grant select on public.objectifs_perso, public.objectifs_perso_partages, public.objectifs_perso_avancees to authenticated;

-- ---------- Avancement ----------
-- Même nom sans accents, majuscules ni espaces autour (comme cleNom dans l'app).
create or replace function public.cle_nom(p_nom text)
returns text language sql immutable set search_path = '' as $$
  select lower(btrim(replace(regexp_replace(normalize(coalesce(p_nom, ''), nfd), '[\u0300-\u036f]', '', 'g'), '’', '''')))
$$;
create or replace function public.debut_annee(p_annee int)
returns timestamptz language sql stable set search_path = '' as $$ select make_timestamptz(p_annee, 1, 1, 0, 0, 0, 'Europe/Paris') $$;

-- depart : meilleure marque d'avant l'année, sinon la première de l'année ; actuel : meilleure marque de l'année, ou total ; atteint_le : quand la cible a été passée.
-- SECURITY DEFINER : les membres d'un groupe voient l'avancement partagé même s'il vient d'un autre groupe, jamais les performances elles-mêmes.
create or replace function public.avancement_objectif(p_objectif uuid)
returns table (depart numeric, actuel numeric, atteint_le timestamptz)
language sql stable security definer set search_path = '' as $$
  with o as (
    select x.*, public.debut_annee(x.annee) as debut, public.debut_annee(x.annee + 1) as fin
    from public.objectifs_perso x where x.id = p_objectif and public.voit_objectif(x.id)
  ), marques as (
    select p.valeur, p.realise_le, case when o.sens = 'min' then p.valeur else -p.valeur end as cle, p.realise_le >= o.debut as cette_annee
    from o
    join public.joueurs j on j.user_id = o.user_id
    join public.performances p on p.joueur_id = j.id and p.statut in ('en_attente', 'confirme') and p.realise_le < o.fin
    join public.disciplines d on d.id = p.discipline_id and d.mode = 'performance' and d.unite = o.unite and d.sens = o.sens
      and public.cle_nom(d.nom) = public.cle_nom(o.nom) and public.cle_nom(d.suffixe) = public.cle_nom(o.suffixe)
    where o.genre = 'marque'
  ), pas as (
    select a.le, sum(a.quantite) over (order by a.le, a.id) as cumul from o join public.objectifs_perso_avancees a on a.objectif_id = o.id where o.genre = 'total'
  )
  select
    case when o.genre = 'marque' then coalesce(
      (select m.valeur from marques m where not m.cette_annee order by m.cle limit 1),
      (select m.valeur from marques m where m.cette_annee order by m.realise_le, m.cle desc limit 1)) else 0 end,
    case when o.genre = 'marque' then (select m.valeur from marques m where m.cette_annee order by m.cle limit 1)
         else coalesce((select max(cumul) from pas), 0) end,
    case when o.genre = 'marque' then (select min(m.realise_le) from marques m where m.cette_annee and m.cle <= case when o.sens = 'min' then o.cible else -o.cible end)
         else (select min(le) from pas where cumul >= o.cible) end
  from o
$$;
revoke execute on function public.avancement_objectif(uuid), public.cle_nom(text), public.debut_annee(int) from public, anon;
grant execute on function public.avancement_objectif(uuid), public.cle_nom(text), public.debut_annee(int) to authenticated;

-- groupes : seulement ceux que la personne connectée a le droit de voir.
create or replace view public.v_objectifs_perso with (security_invoker = on) as
  select o.id, o.user_id, o.annee, o.genre, o.nom, o.cible, o.unite, o.sens, o.suffixe, o.cree_le, a.depart, a.actuel, a.atteint_le,
         array(select s.groupe_id from public.objectifs_perso_partages s where s.objectif_id = o.id) as groupes
  from public.objectifs_perso o cross join lateral public.avancement_objectif(o.id) a;
revoke all on public.v_objectifs_perso from anon, public, authenticated;
grant select on public.v_objectifs_perso to authenticated;

-- ---------- Actions ----------
create or replace function public.partager_objectif_perso(p_objectif uuid, p_groupe uuid, p_partage boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.objectifs_perso;
begin
  select * into o from public.objectifs_perso where id = p_objectif and user_id = auth.uid();
  if not found then raise exception 'objectif_perso_refuse'; end if;
  if not p_partage then
    delete from public.objectifs_perso_partages where objectif_id = p_objectif and groupe_id = p_groupe;
    return;
  end if;
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  insert into public.objectifs_perso_partages (objectif_id, groupe_id) values (p_objectif, p_groupe) on conflict do nothing;
  if found then
    perform public.notifier(public.membres_actifs(p_groupe), 'Objectif ' || o.annee,
      public.pseudo_de(auth.uid()) || ' s’engage devant la bande : ' || o.nom || '.', auth.uid());
  end if;
end;
$$;

-- p_groupe : le groupe qui le verra, ou null pour le garder pour soi.
create or replace function public.creer_objectif_perso(p_annee int, p_genre text, p_nom text, p_cible numeric, p_unite text, p_sens text,
  p_suffixe text default null, p_groupe uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_annee int := extract(year from now() at time zone 'Europe/Paris');
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  if p_annee is null or p_annee not between v_annee and v_annee + 1 then raise exception 'annee_invalide'; end if;
  if p_cible is null or p_cible <= 0 then raise exception 'valeur_invalide'; end if;
  if (select count(*) from public.objectifs_perso where user_id = auth.uid() and annee = p_annee) >= 30 then raise exception 'trop_d_objectifs'; end if;
  insert into public.objectifs_perso (user_id, annee, genre, nom, cible, unite, sens, suffixe)
    values (auth.uid(), p_annee, p_genre, btrim(p_nom), p_cible, p_unite, p_sens, nullif(btrim(p_suffixe), '')) returning id into v_id;
  if p_groupe is not null then perform public.partager_objectif_perso(v_id, p_groupe, true); end if;
  return v_id;
end;
$$;

-- Ajouter ce qu'on vient de faire (genre « total »), une fois l'année commencée.
create or replace function public.avancer_objectif_perso(p_objectif uuid, p_quantite numeric)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.objectifs_perso;
begin
  select * into o from public.objectifs_perso where id = p_objectif and user_id = auth.uid() and genre = 'total' for update;
  if not found then raise exception 'objectif_perso_refuse'; end if;
  if p_quantite is null or p_quantite <= 0 then raise exception 'valeur_invalide'; end if;
  if now() < public.debut_annee(o.annee) then raise exception 'annee_pas_commencee'; end if;
  insert into public.objectifs_perso_avancees (objectif_id, quantite, le)
    values (p_objectif, p_quantite, least(now(), public.debut_annee(o.annee + 1) - interval '1 second'));
end;
$$;

create or replace function public.annuler_avancee(p_objectif uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_mon_objectif(p_objectif) then raise exception 'objectif_perso_refuse'; end if;
  delete from public.objectifs_perso_avancees
    where id = (select a.id from public.objectifs_perso_avancees a where a.objectif_id = p_objectif order by a.le desc, a.id desc limit 1);
end;
$$;

create or replace function public.supprimer_objectif_perso(p_objectif uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.objectifs_perso where id = p_objectif and user_id = auth.uid();
  if not found then raise exception 'objectif_perso_refuse'; end if;
end;
$$;

revoke execute on function public.partager_objectif_perso(uuid, uuid, boolean), public.creer_objectif_perso(int, text, text, numeric, text, text, text, uuid),
  public.avancer_objectif_perso(uuid, numeric), public.annuler_avancee(uuid), public.supprimer_objectif_perso(uuid) from public, anon;
grant execute on function public.partager_objectif_perso(uuid, uuid, boolean), public.creer_objectif_perso(int, text, text, numeric, text, text, text, uuid),
  public.avancer_objectif_perso(uuid, numeric), public.annuler_avancee(uuid), public.supprimer_objectif_perso(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('16_objectifs_perso.sql')
  on conflict (fichier) do update set applique_le = now();
