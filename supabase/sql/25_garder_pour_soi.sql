-- 25 : une marque refusée peut être gardée pour soi. À coller après 24. Rejouable sans risque.
-- Elle reste dans les records perso de la personne, et plus personne d'autre ne la voit dans le groupe.
alter table public.performances add column if not exists perso boolean not null default false;

drop policy if exists performances_lecture on public.performances;
create policy performances_lecture on public.performances for select to authenticated
  using (public.est_membre(groupe_id) and (not perso or joueur_id = public.mon_joueur(groupe_id)));

-- Seule la personne qui l'a faite, et seulement si le groupe l'a refusée.
create or replace function public.garder_pour_moi(p_perf uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.performances set perso = true
    where id = p_perf and statut = 'conteste' and public.est_membre(groupe_id) and joueur_id = public.mon_joueur(groupe_id);
  if not found then raise exception 'garder_refuse'; end if;
end;
$$;
revoke execute on function public.garder_pour_moi(uuid) from public, anon;
grant execute on function public.garder_pour_moi(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('25_garder_pour_soi.sql')
  on conflict (fichier) do update set applique_le = now();
notify pgrst, 'reload schema';
