-- 03_groupes.sql : groupes, membres, joueurs, invitations. À coller après 02. Rejouable sans risque.
-- Règle : on lit les données d'un groupe seulement si on en est membre actif.
-- Toute écriture passe par des fonctions vérifiées (creer_groupe, rejoindre_groupe…), jamais en direct.

-- ---------- Tables ----------
create table if not exists public.groupes (
  id       uuid primary key default gen_random_uuid(),
  nom      text not null check (char_length(nom) between 2 and 40 and nom = btrim(nom)),
  cree_par uuid references auth.users (id) on delete set null,
  cree_le  timestamptz not null default now()
);

create table if not exists public.membres (
  groupe_id  uuid not null references public.groupes (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       text not null default 'membre' check (role in ('proprietaire', 'membre')),
  statut     text not null default 'actif' check (statut in ('actif', 'retire')),
  rejoint_le timestamptz not null default now(),
  retire_le  timestamptz,
  primary key (groupe_id, user_id)
);
create index if not exists membres_user on public.membres (user_id);

-- Un joueur appartient à un groupe. user_id vide : invité sans compte, ou compte supprimé (« Ancien membre »).
create table if not exists public.joueurs (
  id        uuid primary key default gen_random_uuid(),
  groupe_id uuid not null references public.groupes (id) on delete cascade,
  user_id   uuid references auth.users (id) on delete set null,
  nom       text not null,
  invite    boolean not null default false,
  cree_le   timestamptz not null default now(),
  unique (groupe_id, user_id)
);

create table if not exists public.invitations (
  code             text primary key,
  groupe_id        uuid not null references public.groupes (id) on delete cascade,
  cree_par         uuid references auth.users (id) on delete set null,
  cree_le          timestamptz not null default now(),
  expire_le        timestamptz not null default now() + interval '7 days',
  utilisations     int not null default 0,
  utilisations_max int not null default 20
);

alter table public.profils add column if not exists groupe_courant uuid references public.groupes (id) on delete set null;

-- ---------- Fonctions de droits (utilisées par les règles RLS) ----------
create or replace function public.est_membre(p_groupe uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.membres m
    where m.groupe_id = p_groupe and m.user_id = (select auth.uid()) and m.statut = 'actif'
  )
$$;

create or replace function public.est_proprietaire(p_groupe uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.membres m
    where m.groupe_id = p_groupe and m.user_id = (select auth.uid()) and m.statut = 'actif' and m.role = 'proprietaire'
  )
$$;

-- Vrai si la personne connectée et p_autre sont membres actifs d'au moins un même groupe.
create or replace function public.partage_un_groupe(p_autre uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.membres a join public.membres b on b.groupe_id = a.groupe_id
    where a.user_id = (select auth.uid()) and a.statut = 'actif' and b.user_id = p_autre and b.statut = 'actif'
  )
$$;

revoke execute on function public.est_membre(uuid), public.est_proprietaire(uuid), public.partage_un_groupe(uuid) from public, anon;
grant execute on function public.est_membre(uuid), public.est_proprietaire(uuid), public.partage_un_groupe(uuid) to authenticated;

-- ---------- RLS ----------
alter table public.groupes enable row level security;
alter table public.membres enable row level security;
alter table public.joueurs enable row level security;
alter table public.invitations enable row level security;

drop policy if exists groupes_lecture on public.groupes;
create policy groupes_lecture on public.groupes for select to authenticated using (public.est_membre(id));
drop policy if exists groupes_renommer on public.groupes;
create policy groupes_renommer on public.groupes for update to authenticated
  using (public.est_proprietaire(id)) with check (public.est_proprietaire(id));

drop policy if exists membres_lecture on public.membres;
create policy membres_lecture on public.membres for select to authenticated using (public.est_membre(groupe_id));

drop policy if exists joueurs_lecture on public.joueurs;
create policy joueurs_lecture on public.joueurs for select to authenticated using (public.est_membre(groupe_id));

drop policy if exists invitations_lecture on public.invitations;
create policy invitations_lecture on public.invitations for select to authenticated using (public.est_membre(groupe_id));

-- Profils : soi-même, plus les membres de ses groupes (pseudo seulement : il n'y a rien d'autre).
drop policy if exists profils_lecture_soi on public.profils;
drop policy if exists profils_lecture on public.profils;
create policy profils_lecture on public.profils for select to authenticated
  using (id = (select auth.uid()) or public.partage_un_groupe(id));

-- Groupe courant : seulement un groupe dont on est membre.
drop policy if exists profils_maj_soi on public.profils;
create policy profils_maj_soi on public.profils for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and (groupe_courant is null or public.est_membre(groupe_courant)));

revoke all on public.groupes, public.membres, public.joueurs, public.invitations from anon, public;
revoke all on public.groupes, public.membres, public.joueurs, public.invitations from authenticated;
grant select on public.groupes, public.membres, public.joueurs, public.invitations to authenticated;
grant update (nom) on public.groupes to authenticated;
grant update (groupe_courant) on public.profils to authenticated;

-- ---------- Actions ----------
create or replace function public.creer_groupe(p_nom text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_groupe uuid;
  v_pseudo text;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  select pseudo into v_pseudo from public.profils where id = v_uid;
  insert into public.groupes (nom, cree_par) values (btrim(p_nom), v_uid) returning id into v_groupe;
  insert into public.membres (groupe_id, user_id, role) values (v_groupe, v_uid, 'proprietaire');
  insert into public.joueurs (groupe_id, user_id, nom) values (v_groupe, v_uid, coalesce(v_pseudo, 'Joueur'));
  update public.profils set groupe_courant = v_groupe where id = v_uid;
  return v_groupe;
end;
$$;

create or replace function public.creer_invitation(p_groupe uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into public.invitations (code, groupe_id, cree_par) values (v_code, p_groupe, auth.uid());
  return v_code;
end;
$$;

create or replace function public.rejoindre_groupe(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.invitations;
  v_statut text;
  v_pseudo text;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  select * into v_inv from public.invitations where code = upper(btrim(p_code)) for update;
  if not found then raise exception 'invitation_inconnue'; end if;
  if v_inv.expire_le < now() or v_inv.utilisations >= v_inv.utilisations_max then raise exception 'invitation_expiree'; end if;

  select statut into v_statut from public.membres where groupe_id = v_inv.groupe_id and user_id = v_uid;
  if v_statut = 'retire' then raise exception 'membre_retire'; end if;
  if v_statut is null then
    select pseudo into v_pseudo from public.profils where id = v_uid;
    insert into public.membres (groupe_id, user_id) values (v_inv.groupe_id, v_uid);
    insert into public.joueurs (groupe_id, user_id, nom) values (v_inv.groupe_id, v_uid, coalesce(v_pseudo, 'Joueur'))
      on conflict (groupe_id, user_id) do nothing;
    update public.invitations set utilisations = utilisations + 1 where code = v_inv.code;
  end if;
  update public.profils set groupe_courant = v_inv.groupe_id where id = v_uid;
  return v_inv.groupe_id;
end;
$$;

create or replace function public.retirer_membre(p_groupe uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_proprietaire(p_groupe) then raise exception 'pas_proprietaire'; end if;
  if p_user = auth.uid() then raise exception 'proprietaire_reste'; end if;
  update public.membres set statut = 'retire', retire_le = now() where groupe_id = p_groupe and user_id = p_user and statut = 'actif';
  update public.profils set groupe_courant = null where id = p_user and groupe_courant = p_groupe;
end;
$$;

create or replace function public.quitter_groupe(p_groupe uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if public.est_proprietaire(p_groupe) then raise exception 'proprietaire_reste'; end if;
  update public.membres set statut = 'retire', retire_le = now() where groupe_id = p_groupe and user_id = auth.uid();
  update public.profils set groupe_courant = null where id = auth.uid() and groupe_courant = p_groupe;
end;
$$;

revoke execute on function public.creer_groupe(text), public.creer_invitation(uuid), public.rejoindre_groupe(text),
  public.retirer_membre(uuid, uuid), public.quitter_groupe(uuid) from public, anon;
grant execute on function public.creer_groupe(text), public.creer_invitation(uuid), public.rejoindre_groupe(text),
  public.retirer_membre(uuid, uuid), public.quitter_groupe(uuid) to authenticated;

-- Le pseudo d'un membre suit son profil dans tous ses groupes.
create or replace function public.joueurs_suivre_pseudo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.pseudo is distinct from old.pseudo and new.pseudo is not null then
    update public.joueurs set nom = new.pseudo where user_id = new.id;
  end if;
  return new;
end;
$$;
revoke execute on function public.joueurs_suivre_pseudo() from public, anon, authenticated;
drop trigger if exists joueurs_suivre_pseudo on public.profils;
create trigger joueurs_suivre_pseudo after update of pseudo on public.profils
  for each row execute function public.joueurs_suivre_pseudo();

-- Nom affiché : « Ancien membre » quand le compte a été supprimé.
create or replace view public.v_joueurs with (security_invoker = on) as
  select j.id, j.groupe_id, j.user_id, j.invite,
         case when j.user_id is null and not j.invite then 'Ancien membre' else j.nom end as nom,
         coalesce(m.statut = 'actif', j.invite) as actif
  from public.joueurs j
  left join public.membres m on m.groupe_id = j.groupe_id and m.user_id = j.user_id;
revoke all on public.v_joueurs from anon, public;
grant select on public.v_joueurs to authenticated;

insert into public.migrations_appliquees (fichier) values ('03_groupes.sql')
  on conflict (fichier) do update set applique_le = now();
