-- 10_push.sql : notifications push (abonnements, file d'envoi, déclencheurs, relances). À coller après 09.
-- Rejouable sans risque. Va avec l'Edge Function « notifier » (supabase/functions/notifier/index.ts).
-- Principe : un événement (résultat à confirmer, défi, pari…) ajoute une ligne dans « notifications » pour chaque
-- personne concernée qui a activé le push ; la base appelle alors la fonction « notifier », qui envoie et efface.
-- Une notification ne contient qu'un titre et une phrase courte. Rien n'est conservé après envoi.
-- Après ce fichier, une seule ligne à coller (adresse de la fonction) : voir docs/NOTES.md.

do $$ begin
  if not exists (select 1 from pg_namespace where nspname = 'net') then create extension if not exists pg_net; end if;
end $$;

-- ---------- Tables ----------
-- Abonnement d'un appareil : donnée personnelle (pas une donnée de groupe), lue par son seul propriétaire.
create table if not exists public.abonnements_push (
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  user_id  uuid not null references auth.users (id) on delete cascade,
  p256dh   text not null check (char_length(p256dh) <= 200),
  auth     text not null check (char_length(auth) <= 100),
  cree_le  timestamptz not null default now()
);
create index if not exists abonnements_push_user on public.abonnements_push (user_id);

-- Réglages : une seule ligne. cles_vapid (clé privée comprise) n'est lisible que par la fonction « notifier ».
create table if not exists public.push_reglages (
  id           int primary key default 1 check (id = 1),
  fonction_url text check (fonction_url like 'https://%'),
  cle_publique text,
  cles_vapid   jsonb
);
insert into public.push_reglages (id) values (1) on conflict (id) do nothing;

-- File d'envoi : vidée par la fonction « notifier ».
create table if not exists public.notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  titre      text not null check (char_length(titre) <= 60),
  texte      text not null check (char_length(texte) <= 160),
  cree_le    timestamptz not null default now(),
  envoyee_le timestamptz
);

alter table public.abonnements_push enable row level security;
alter table public.push_reglages enable row level security;
alter table public.notifications enable row level security;
drop policy if exists abonnements_lecture_soi on public.abonnements_push;
create policy abonnements_lecture_soi on public.abonnements_push for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.abonnements_push, public.push_reglages, public.notifications from anon, public, authenticated;
grant select on public.abonnements_push to authenticated;
-- La fonction « notifier » lit et vide ces tables avec la clé secrète (rôle service_role) : droits explicites,
-- car le projet ne donne pas automatiquement l'accès aux nouvelles tables.
grant select, update on public.push_reglages to service_role;
grant select, update, delete on public.notifications to service_role;
grant select, delete on public.abonnements_push to service_role;

-- ---------- Abonnement depuis l'app ----------
create or replace function public.cle_publique_push()
returns text language sql stable security definer set search_path = '' as $$
  select cle_publique from public.push_reglages where id = 1 and (select auth.uid()) is not null
$$;

create or replace function public.enregistrer_abonnement(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  insert into public.abonnements_push (endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, cree_le = now();
end;
$$;

create or replace function public.retirer_abonnement(p_endpoint text)
returns void language sql security definer set search_path = '' as $$
  delete from public.abonnements_push where endpoint = p_endpoint and user_id = (select auth.uid())
$$;

-- ---------- Envoi ----------
-- Ajoute une notification pour chaque personne abonnée de la liste (jamais à l'auteur de l'action).
create or replace function public.notifier(p_users uuid[], p_titre text, p_texte text, p_auteur uuid default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, titre, texte)
  select distinct u, left(p_titre, 60), left(p_texte, 160)
  from unnest(p_users) as u
  where u is not null and u is distinct from p_auteur
    and exists (select 1 from public.abonnements_push a where a.user_id = u)
$$;

-- Essai depuis le Profil : une notification pour soi.
create or replace function public.tester_push()
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform public.notifier(array[auth.uid()], 'B/ro', 'Les notifications fonctionnent sur cet appareil.');
  return exists (select 1 from public.abonnements_push where user_id = auth.uid());
end;
$$;

-- Une fois par lot d'insertions : la base appelle la fonction « notifier » (asynchrone, après validation).
create or replace function public.appeler_notifier()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_url text;
begin
  select fonction_url into v_url from public.push_reglages where id = 1;
  if v_url is not null then
    perform net.http_post(url := v_url, body := '{}'::jsonb, headers := '{"Content-Type": "application/json"}'::jsonb);
  end if;
  return null;
end;
$$;
drop trigger if exists notifications_envoyer on public.notifications;
create trigger notifications_envoyer after insert on public.notifications
  for each statement execute function public.appeler_notifier();

-- ---------- Qui doit confirmer ----------
create or replace function public.pseudo_de(p_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select pseudo from public.profils where id = p_user), 'Quelqu’un')
$$;

-- Joueurs (membres actifs) d'un autre camp que l'auteur de la saisie.
create or replace function public.confirmateurs_resultat(p_resultat uuid)
returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct j.user_id), '{}')
  from public.resultats r
  join public.camp_joueurs cj on cj.resultat_id = r.id
  join public.joueurs j on j.id = cj.joueur_id
  join public.membres m on m.groupe_id = r.groupe_id and m.user_id = j.user_id and m.statut = 'actif'
  where r.id = p_resultat and j.user_id is distinct from r.saisi_par
    and cj.camp_id is distinct from public.mon_camp(r.id, r.saisi_par)
$$;

-- Membres actifs sauf l'auteur et le joueur concerné.
create or replace function public.confirmateurs_perf(p_perf uuid)
returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(m.user_id), '{}')
  from public.performances p
  join public.membres m on m.groupe_id = p.groupe_id and m.statut = 'actif'
  where p.id = p_perf and m.user_id is distinct from p.saisi_par
    and m.user_id is distinct from (select user_id from public.joueurs where id = p.joueur_id)
$$;

create or replace function public.membres_actifs(p_groupe uuid)
returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(user_id), '{}') from public.membres where groupe_id = p_groupe and statut = 'actif'
$$;

-- ---------- Déclencheurs ----------
-- Résultat saisi ou corrigé : différé à la fin de la transaction, quand les camps sont écrits.
create or replace function public.push_resultat()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r public.resultats;
begin
  select * into r from public.resultats where id = new.id;
  if not found or r.statut <> 'en_attente' then return null; end if;
  if tg_op = 'UPDATE' and new.version = old.version then return null; end if;
  perform public.notifier(public.confirmateurs_resultat(r.id), 'À confirmer',
    public.pseudo_de(r.saisi_par) || ' a saisi un résultat de ' || (select nom from public.disciplines where id = r.discipline_id) || '.',
    r.saisi_par);
  return null;
end;
$$;
drop trigger if exists resultats_push on public.resultats;
create constraint trigger resultats_push after insert or update on public.resultats
  deferrable initially deferred for each row execute function public.push_resultat();

create or replace function public.push_performance()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.notifier(public.confirmateurs_perf(new.id), 'À confirmer',
    public.pseudo_de(new.saisi_par) || ' a saisi une performance en ' || (select nom from public.disciplines where id = new.discipline_id) || '.',
    new.saisi_par);
  return null;
end;
$$;
drop trigger if exists performances_push on public.performances;
create trigger performances_push after insert on public.performances for each row execute function public.push_performance();

create or replace function public.push_defi()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.notifier(array[(select user_id from public.joueurs where id = new.cible_id)], 'Nouveau défi',
    (select nom from public.joueurs where id = new.auteur_id) || ' te défie en ' || (select nom from public.disciplines where id = new.discipline_id) || '.');
  return null;
end;
$$;
drop trigger if exists defis_push on public.defis;
create trigger defis_push after insert on public.defis for each row execute function public.push_defi();

create or replace function public.push_pari()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform public.notifier(public.membres_actifs(new.groupe_id), 'Nouveau pari', new.question, new.cree_par);
  elsif new.statut = 'a_confirmer' and old.statut <> 'a_confirmer' then
    perform public.notifier(public.membres_actifs(new.groupe_id), 'Réponse à confirmer', new.question, new.resolu_par);
  end if;
  return null;
end;
$$;
drop trigger if exists paris_push on public.paris;
create trigger paris_push after insert or update of statut on public.paris for each row execute function public.push_pari();

-- ---------- Relances (décision 2) : chaque soir, ce qui attend depuis plus d'un jour ----------
create or replace function public.relancer_confirmations()
returns void language plpgsql security definer set search_path = '' as $$
declare x record;
begin
  for x in select id from public.resultats
           where statut = 'en_attente' and saisi_le between now() - interval '8 days' and now() - interval '1 day' loop
    perform public.notifier(public.confirmateurs_resultat(x.id), 'Relance', 'Un résultat attend ta confirmation.');
  end loop;
  for x in select id from public.performances
           where statut = 'en_attente' and saisi_le between now() - interval '8 days' and now() - interval '1 day' loop
    perform public.notifier(public.confirmateurs_perf(x.id), 'Relance', 'Une performance attend une confirmation.');
  end loop;
end;
$$;

do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('bro-relances', '0 18 * * *', 'select public.relancer_confirmations()');
  end if;
end $$;

-- ---------- Droits ----------
revoke execute on function public.cle_publique_push(), public.enregistrer_abonnement(text, text, text),
  public.retirer_abonnement(text), public.tester_push() from public, anon;
grant execute on function public.cle_publique_push(), public.enregistrer_abonnement(text, text, text),
  public.retirer_abonnement(text), public.tester_push() to authenticated;
revoke execute on function public.notifier(uuid[], text, text, uuid), public.appeler_notifier(), public.pseudo_de(uuid),
  public.confirmateurs_resultat(uuid), public.confirmateurs_perf(uuid), public.membres_actifs(uuid),
  public.push_resultat(), public.push_performance(), public.push_defi(), public.push_pari(),
  public.relancer_confirmations() from public, anon, authenticated;

insert into public.migrations_appliquees (fichier) values ('10_push.sql')
  on conflict (fichier) do update set applique_le = now();
