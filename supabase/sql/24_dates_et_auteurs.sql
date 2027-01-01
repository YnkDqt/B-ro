-- 24 : changer la date d'un match ou d'une marque, et savoir qui a écrit « à revoir ». À coller après 23. Rejouable sans risque.

-- ---------- Qui a contesté ----------
alter table public.resultats add column if not exists conteste_par uuid references auth.users (id) on delete set null;
alter table public.performances add column if not exists conteste_par uuid references auth.users (id) on delete set null;

-- Posé quand le statut devient « conteste », vidé dès qu'il ne l'est plus : aucune fonction n'a à s'en occuper.
create or replace function public.noter_conteste_par()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.conteste_par := case when new.statut = 'conteste' then auth.uid() end;
  return new;
end;
$$;
revoke execute on function public.noter_conteste_par() from public, anon, authenticated;
drop trigger if exists noter_conteste_par on public.resultats;
create trigger noter_conteste_par before update on public.resultats for each row
  when (old.statut is distinct from new.statut) execute function public.noter_conteste_par();
drop trigger if exists noter_conteste_par on public.performances;
create trigger noter_conteste_par before update on public.performances for each row
  when (old.statut is distinct from new.statut) execute function public.noter_conteste_par();

-- Les matchs déjà contestés : le journal des modifications sait par qui. Les marques n'y étaient pas notées.
update public.resultats r set conteste_par = (
    select l.par from public.change_log l where l.resultat_id = r.id and l.action = 'contestation' order by l.id desc limit 1)
  where r.statut = 'conteste' and r.conteste_par is null;

-- ---------- Date d'un match : elle se corrige comme le reste, et se confirme à nouveau ----------
-- L'ancienne version est retirée : deux fonctions du même nom se gêneraient. L'appel sans date marche toujours et ne la change pas.
drop function if exists public.corriger_resultat(uuid, jsonb, uuid);
create or replace function public.corriger_resultat(p_resultat uuid, p_camps jsonb, p_discipline uuid default null, p_joue_le timestamptz default null)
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
  update public.resultats set discipline_id = v_discipline, joue_le = least(coalesce(p_joue_le, r.joue_le), now()),
    statut = 'en_attente', saisi_par = auth.uid(), saisi_le = now(),
    confirme_par = null, confirme_le = null, motif = null, version = version + 1
    where id = p_resultat;
  insert into public.change_log (groupe_id, resultat_id, par, action, avant, apres)
    values (r.groupe_id, p_resultat, auth.uid(), 'correction', v_avant, public.resultat_json(p_resultat));
  perform public.valider_si_seul(p_resultat);
end;
$$;
revoke execute on function public.corriger_resultat(uuid, jsonb, uuid, timestamptz) from public, anon;
grant execute on function public.corriger_resultat(uuid, jsonb, uuid, timestamptz) to authenticated;

-- ---------- Date d'une marque : qui l'a notée ou qui l'a faite. La marque ne change pas, donc rien à confirmer. ----------
create or replace function public.dater_performance(p_perf uuid, p_realise_le timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.performances;
  v_date timestamptz := least(p_realise_le, now());
begin
  select * into p from public.performances where id = p_perf and statut <> 'annule' for update;
  if not found or not public.est_membre(p.groupe_id) or p_realise_le is null or (p.saisi_par is distinct from auth.uid()
     and not exists (select 1 from public.joueurs j where j.id = p.joueur_id and j.user_id = auth.uid())) then
    raise exception 'date_refusee';
  end if;
  if exists (select 1 from public.groupes where id = p.groupe_id and archive_le is not null) then raise exception 'groupe_archive'; end if;
  update public.performances set realise_le = v_date where id = p_perf;
  insert into public.change_log (groupe_id, par, action, avant, apres)
    values (p.groupe_id, auth.uid(), 'correction', jsonb_build_object('performance_id', p.id, 'realise_le', p.realise_le),
            jsonb_build_object('performance_id', p.id, 'realise_le', v_date));
end;
$$;
revoke execute on function public.dater_performance(uuid, timestamptz) from public, anon;
grant execute on function public.dater_performance(uuid, timestamptz) to authenticated;

insert into public.migrations_appliquees (fichier) values ('24_dates_et_auteurs.sql')
  on conflict (fichier) do update set applique_le = now();
notify pgrst, 'reload schema';
