-- 01_controle_base.sql : registre des fichiers SQL exécutés, lu par l'écran « Contrôle de la base ».
-- À coller tel quel dans Supabase > SQL Editor. Rejouable sans risque.

create table if not exists public.migrations_appliquees (
  fichier    text primary key,
  applique_le timestamptz not null default now()
);

alter table public.migrations_appliquees enable row level security;

-- Lecture seule pour les personnes connectées (aucune donnée personnelle). Écriture : SQL Editor uniquement.
drop policy if exists migrations_lecture on public.migrations_appliquees;
create policy migrations_lecture on public.migrations_appliquees
  for select to authenticated using (true);

revoke all on public.migrations_appliquees from anon, public;
revoke insert, update, delete, truncate on public.migrations_appliquees from authenticated;
grant select on public.migrations_appliquees to authenticated;

insert into public.migrations_appliquees (fichier) values ('01_controle_base.sql')
  on conflict (fichier) do update set applique_le = now();
