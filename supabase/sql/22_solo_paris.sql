-- 22_solo_paris.sql : s'entraîner en solo à tous les jeux, et paris longs (jusqu'à 50 ans) avec rappels. Rejouable.

-- ---------- Solo ----------
-- fleches : coups joués ; touches : réussis ; score : total de la partie (bowling, yams, mini-golf, flipper…), sinon vide.

alter table public.entrainements add column if not exists score bigint;
alter table public.entrainements drop constraint if exists entrainements_genre_check;
alter table public.entrainements add constraint entrainements_genre_check check (genre ~ '^[a-z0-9-]{2,30}$');
alter table public.entrainements drop constraint if exists entrainements_score_check;
alter table public.entrainements add constraint entrainements_score_check check (score between 0 and 999999999999);

drop function if exists public.noter_entrainement(text, int, int, int);
create or replace function public.noter_entrainement(p_genre text, p_fleches int, p_touches int, p_volee int default null, p_score bigint default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  insert into public.entrainements (user_id, genre, fleches, touches, volee, score)
  values (auth.uid(), p_genre, p_fleches, p_touches, p_volee, p_score) returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.noter_entrainement(text, int, int, int, bigint) from public, anon;
grant execute on function public.noter_entrainement(text, int, int, int, bigint) to authenticated;

-- ---------- Paris longs ----------
-- verdict_le : le jour où on saura. ferme_le : fin des réponses, un mois au plus, pour que personne n'attende de voir venir.
alter table public.paris add column if not exists verdict_le timestamptz;
update public.paris set verdict_le = ferme_le where verdict_le is null;
alter table public.paris alter column verdict_le set not null;

-- p_ferme_le garde son nom : c'est la date du verdict.
create or replace function public.creer_pari(p_groupe uuid, p_question text, p_options text[], p_ferme_le timestamptz,
  p_gage text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_options text[];
  v_id uuid;
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  select array_agg(o order by n) into v_options
    from (select distinct on (lower(btrim(o))) btrim(o) as o, n
          from unnest(p_options) with ordinality as t(o, n) where btrim(coalesce(o, '')) <> ''
          order by lower(btrim(o)), n) s;
  if coalesce(array_length(v_options, 1), 0) not between 2 and 6
     or exists (select 1 from unnest(v_options) o where char_length(o) > 40) then
    raise exception 'options_invalides';
  end if;
  if p_ferme_le is null or p_ferme_le <= now() or p_ferme_le > now() + interval '50 years' then
    raise exception 'date_invalide';
  end if;
  insert into public.paris (groupe_id, question, options, gage, cree_par, ferme_le, verdict_le)
    values (p_groupe, btrim(p_question), v_options, nullif(btrim(p_gage), ''), auth.uid(),
      case when p_ferme_le > now() + interval '31 days' then now() + interval '30 days' else p_ferme_le end, p_ferme_le)
    returning id into v_id;
  return v_id;
end;
$$;

/* Le rappel à envoyer ce jour-là, ou null. Plus d'un an : chaque année ; plus de deux mois : chaque mois, en comptant depuis la fin.
   Puis une semaine avant, le jour même, et une semaine après si personne n'a tranché. */
create or replace function public.rappel_pari(p_cree date, p_verdict date, p_jour date)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_jour = p_verdict then 'C’est le jour du verdict'
    when p_jour = p_verdict + 7 then 'Alors, qui avait raison ?'
    when p_jour = p_verdict - 7 and p_verdict - p_cree > 31 then 'Verdict dans une semaine'
    when p_jour <= p_cree + 20 or p_jour > p_verdict then null
    when p_verdict > p_cree + interval '1 year' then
      (select case when k = 1 then 'Plus qu’un an' else 'Encore ' || k || ' ans' end
       from generate_series(1, 50) k where (p_verdict - make_interval(years => k))::date = p_jour)
    when p_verdict > p_cree + interval '2 months' then
      (select case when k = 1 then 'Plus qu’un mois' else 'Encore ' || k || ' mois' end
       from generate_series(1, 12) k where (p_verdict - make_interval(months => k))::date = p_jour limit 1)
  end
$$;

create or replace function public.rappeler_paris()
returns void language plpgsql security definer set search_path = '' as $$
declare x record;
begin
  for x in
    select p.groupe_id, p.question, public.rappel_pari((p.cree_le at time zone 'Europe/Paris')::date,
      (p.verdict_le at time zone 'Europe/Paris')::date, (now() at time zone 'Europe/Paris')::date) as rappel
    from public.paris p where p.statut = 'ouvert'
  loop
    if x.rappel is not null then
      perform public.notifier(public.membres_actifs(x.groupe_id), x.rappel, x.question);
    end if;
  end loop;
end;
$$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('bro-paris', '0 10 * * *', 'select public.rappeler_paris()');
  end if;
end $$;

revoke execute on function public.rappel_pari(date, date, date), public.rappeler_paris() from public, anon, authenticated;
revoke execute on function public.creer_pari(uuid, text, text[], timestamptz, text) from public, anon;
grant execute on function public.creer_pari(uuid, text, text[], timestamptz, text) to authenticated;

insert into public.migrations_appliquees (fichier) values ('22_solo_paris.sql')
  on conflict (fichier) do update set applique_le = now();
notify pgrst, 'reload schema';
