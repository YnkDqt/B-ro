-- 18 : records en distance et dénivelé (trail, rando). Classés au km-effort : la distance, plus 1 km par 100 m de montée.
-- Le temps est facultatif : à effort égal, le plus rapide passe devant, et une marque sans temps passe derrière.
-- Un record se compte ainsi quand son unité est « km-effort » : ceux déjà créés avec cette unité en profitent.

alter table public.performances add column if not exists distance_km numeric(7, 3);
alter table public.performances add column if not exists denivele_m int;
alter table public.performances add column if not exists duree_s int;
alter table public.performances drop constraint if exists performances_trail;
alter table public.performances add constraint performances_trail check (
  (distance_km is null and denivele_m is null and duree_s is null)
  or (distance_km is not null and denivele_m is not null and distance_km > 0 and distance_km <= 2000 and denivele_m between 0 and 200000
      and (duree_s is null or duree_s between 1 and 10000000)));

-- Les anciennes versions sont retirées : deux fonctions du même nom se gêneraient. L'appel sans distance marche toujours.
drop function if exists public.saisir_performance(uuid, uuid, uuid, numeric, timestamptz, text);
drop function if exists public.saisir_performance(uuid, uuid, uuid, numeric, timestamptz, text, numeric, int);
create or replace function public.saisir_performance(p_groupe uuid, p_discipline uuid, p_joueur uuid, p_valeur numeric,
  p_realise_le timestamptz default null, p_preuve text default null, p_distance numeric default null, p_denivele int default null,
  p_duree int default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_suffixe text;
  v_distance numeric := round(p_distance, 3);
  v_valeur numeric := p_valeur;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  select suffixe into v_suffixe from public.disciplines
    where id = p_discipline and groupe_id = p_groupe and mode = 'performance' and not archivee;
  if not found then raise exception 'discipline_invalide'; end if;
  if not exists (select 1 from public.joueurs where id = p_joueur and groupe_id = p_groupe) then raise exception 'joueur_hors_groupe'; end if;
  if (p_distance is null) <> (p_denivele is null) then raise exception 'valeur_invalide'; end if;
  if p_duree is not null and (p_distance is null or p_duree not between 1 and 10000000) then raise exception 'valeur_invalide'; end if;
  if p_distance is not null then
    if lower(trim(coalesce(v_suffixe, ''))) <> 'km-effort' or v_distance <= 0 or v_distance > 2000 or p_denivele not between 0 and 200000 then
      raise exception 'valeur_invalide';
    end if;
    v_valeur := v_distance + p_denivele / 100.0;
  end if;
  if v_valeur is null or v_valeur < 0 then raise exception 'valeur_invalide'; end if;
  if p_preuve is not null and not public.preuve_valable(p_groupe, p_preuve) then raise exception 'preuve_invalide'; end if;
  insert into public.performances (groupe_id, discipline_id, joueur_id, valeur, distance_km, denivele_m, duree_s, realise_le, saisi_par, preuve_chemin, preuve_par)
    values (p_groupe, p_discipline, p_joueur, v_valeur, v_distance, p_denivele, p_duree, coalesce(least(p_realise_le, now()), now()), auth.uid(),
            p_preuve, case when p_preuve is not null then auth.uid() end)
    returning id into v_id;
  if cardinality(public.confirmateurs_perf(v_id)) = 0 then
    update public.performances set statut = 'confirme', auto = true, confirme_le = now() where id = v_id;
  end if;
  return v_id;
end;
$$;
revoke execute on function public.saisir_performance(uuid, uuid, uuid, numeric, timestamptz, text, numeric, int, int) from public, anon;
grant execute on function public.saisir_performance(uuid, uuid, uuid, numeric, timestamptz, text, numeric, int, int) to authenticated;

-- cle : la marque, puis le temps ; Postgres compare le premier, et le second seulement à égalité.
create or replace view public.v_records_historique with (security_invoker = on) as
  with p as (
    select pf.id, pf.groupe_id, pf.discipline_id, pf.joueur_id, pf.valeur, pf.realise_le, pf.saisi_le, d.unite,
           array[case when d.sens = 'min' then pf.valeur else -pf.valeur end, coalesce(pf.duree_s, 1000000000)] as cle,
           pf.distance_km, pf.denivele_m, pf.duree_s
    from public.performances pf join public.disciplines d on d.id = pf.discipline_id
    where pf.statut = 'confirme' and pf.preuve_chemin is not null
  ), o as (
    select p.*, min(cle) over (partition by discipline_id order by saisi_le, id rows between unbounded preceding and 1 preceding) as avant
    from p
  )
  select o.id, o.groupe_id, o.discipline_id, o.joueur_id, j.nom, o.valeur, o.unite, o.realise_le, o.saisi_le,
         row_number() over (partition by o.discipline_id order by o.saisi_le desc, o.id desc) = 1 as en_cours,
         o.distance_km, o.denivele_m, o.duree_s
  from o join public.v_joueurs j on j.id = o.joueur_id
  where o.avant is null or o.cle < o.avant;

insert into public.migrations_appliquees (fichier) values ('18_trail.sql')
  on conflict (fichier) do update set applique_le = now();
