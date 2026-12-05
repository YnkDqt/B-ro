-- 11_corrections.sql : corrections de l'audit du 05/12/2026. À coller après 10. Rejouable sans risque.
-- 1. Corriger un résultat peut changer sa discipline (saisi en babyfoot au lieu de ping-pong) :
--    l'app le proposait, mais la base gardait l'ancienne discipline. Les deux classements sont recalculés.
-- 2. Bilan de soirée : une victoire = finir 1er (ex æquo compris), pas « gagner des points Elo ».
--    Un match nul ou une 2e place de Monopoly ne comptent plus comme des victoires.

-- ---------- 1. Correction avec changement de discipline ----------
drop function if exists public.corriger_resultat(uuid, jsonb);
create or replace function public.corriger_resultat(p_resultat uuid, p_camps jsonb, p_discipline uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.resultats;
  v_avant jsonb;
  v_discipline uuid;
begin
  select * into r from public.resultats where id = p_resultat for update;
  if not found or not public.est_membre(r.groupe_id) then raise exception 'correction_refusee'; end if;
  if r.statut = 'annule' then raise exception 'resultat_annule'; end if;
  if r.saisi_par is distinct from auth.uid() and public.mon_camp(p_resultat, auth.uid()) is null then
    raise exception 'correction_refusee';
  end if;
  v_discipline := coalesce(p_discipline, r.discipline_id);
  if v_discipline <> r.discipline_id and not exists (
       select 1 from public.disciplines where id = v_discipline and groupe_id = r.groupe_id and mode = 'match' and not archivee) then
    raise exception 'discipline_invalide';
  end if;
  v_avant := public.resultat_json(p_resultat);
  perform public.ecrire_camps(p_resultat, r.groupe_id, p_camps);
  update public.resultats set discipline_id = v_discipline, statut = 'en_attente', saisi_par = auth.uid(), saisi_le = now(),
    confirme_par = null, confirme_le = null, motif = null, version = version + 1
    where id = p_resultat;
  insert into public.change_log (groupe_id, resultat_id, par, action, avant, apres)
    values (r.groupe_id, p_resultat, auth.uid(), 'correction', v_avant, public.resultat_json(p_resultat));
end;
$$;
revoke execute on function public.corriger_resultat(uuid, jsonb, uuid) from public, anon;
grant execute on function public.corriger_resultat(uuid, jsonb, uuid) to authenticated;

-- Recalcul de l'Elo : la discipline d'avant aussi, quand elle change.
create or replace function public.resultats_elo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.statut = 'confirme' or new.statut = 'confirme' then
    perform public.recalculer_elo(new.discipline_id);
    if old.discipline_id <> new.discipline_id and old.statut = 'confirme' then
      perform public.recalculer_elo(old.discipline_id);
    end if;
  end if;
  return null;
end;
$$;
revoke execute on function public.resultats_elo() from public, anon, authenticated;

-- ---------- 2. Bilan de soirée ----------
create or replace view public.v_bilan_soiree with (security_invoker = on) as
  select r.soiree_id, v.groupe_id, v.joueur_id, j.nom,
         count(*)::int as matchs,
         count(*) filter (where c.rang = 1 and exists (
           select 1 from public.camps autre where autre.resultat_id = r.id and autre.rang > 1))::int as victoires,
         sum(v.delta) as total
  from public.elo_variations v
  join public.resultats r on r.id = v.resultat_id
  join public.camp_joueurs cj on cj.resultat_id = v.resultat_id and cj.joueur_id = v.joueur_id
  join public.camps c on c.id = cj.camp_id
  join public.v_joueurs j on j.id = v.joueur_id
  where r.soiree_id is not null
  group by r.soiree_id, v.groupe_id, v.joueur_id, j.nom;
revoke all on public.v_bilan_soiree from anon, public;
grant select on public.v_bilan_soiree to authenticated;

insert into public.migrations_appliquees (fichier) values ('11_corrections.sql')
  on conflict (fichier) do update set applique_le = now();
