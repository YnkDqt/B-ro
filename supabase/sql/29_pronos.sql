-- 29_pronos.sql : pronostics foot de la saison (classements, visions, cracks) et palmarès des années passées. À coller après 28. Rejouable sans risque.
-- Règles :
--   * une saison a une date limite : avant, chacun ne voit que les siens ; après, tout le monde voit tout et plus rien ne change ;
--   * par championnat : les 8 premiers, les 4 derniers, 3 visions positives, 3 négatives, et buteur, passeur, joueur, entraîneur ;
--   * champion trouvé 5, bonne place 3, une place d'écart 2, deux places 1 ; vision 1 (gros coup x4, plat du pied x2, un de chaque par championnat) ; crack 2 ;
--   * gagne la saison qui gagne le plus de championnats, puis le plus de points. Rien à voir avec le classement des matchs ;
--   * les pronos ne se lisent que par lire_pronos(), et les points se calculent ici.

create table if not exists public.pronos_saisons (
  id        uuid primary key default gen_random_uuid(),
  groupe_id uuid not null references public.groupes (id) on delete cascade,
  nom       text not null check (char_length(nom) between 2 and 20 and nom = btrim(nom)),
  joueurs   uuid[] not null check (cardinality(joueurs) between 1 and 20),
  limite    timestamptz, -- vide : une année passée, dont on ne garde que le palmarès
  palmares  jsonb,       -- [{ "joueur", "titres", "points" }] une fois la saison finie
  cree_par  uuid references auth.users (id) on delete set null,
  cree_le   timestamptz not null default now(),
  fini_le   timestamptz,
  unique (groupe_id, nom),
  check (limite is not null or palmares is not null)
);

create table if not exists public.pronos_championnats (
  id        uuid primary key default gen_random_uuid(),
  saison_id uuid not null references public.pronos_saisons (id) on delete cascade,
  groupe_id uuid not null references public.groupes (id) on delete cascade,
  ordre     int not null,
  nom       text not null check (char_length(nom) between 2 and 30 and nom = btrim(nom)),
  equipes   text[] not null check (cardinality(equipes) between 12 and 30),
  reel      text[], -- le vrai classement, du premier au dernier ; provisoire tant que la saison n'est pas finie
  maj_par   uuid references auth.users (id) on delete set null,
  maj_le    timestamptz
);
create index if not exists pronos_championnats_saison on public.pronos_championnats (saison_id, ordre);

create table if not exists public.pronos (
  championnat_id uuid not null references public.pronos_championnats (id) on delete cascade,
  joueur_id      uuid not null references public.joueurs (id) on delete cascade,
  haut           text[] not null check (cardinality(haut) = 8), -- '' : pas encore choisi
  bas            text[] not null check (cardinality(bas) = 4),
  visions        jsonb not null, -- 6 x { "texte", "bonus" } : trois positives, puis trois négatives
  cracks         text[] not null check (cardinality(cracks) = 4), -- buteur, passeur, joueur, entraîneur
  verdicts       jsonb not null default '{}', -- { "v0"…"v5", "c0"…"c3" : vrai ou faux }
  par            uuid references auth.users (id) on delete set null,
  maj_le         timestamptz not null default now(),
  primary key (championnat_id, joueur_id)
);
create index if not exists pronos_joueur on public.pronos (joueur_id);

alter table public.pronos_saisons enable row level security;
alter table public.pronos_championnats enable row level security;
alter table public.pronos enable row level security;
drop policy if exists pronos_saisons_lecture on public.pronos_saisons;
create policy pronos_saisons_lecture on public.pronos_saisons for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists pronos_championnats_lecture on public.pronos_championnats;
create policy pronos_championnats_lecture on public.pronos_championnats for select to authenticated using (public.est_membre(groupe_id));
-- Les pronos : aucune lecture directe.
revoke all on public.pronos_saisons, public.pronos_championnats, public.pronos from anon, public, authenticated;
grant select on public.pronos_saisons, public.pronos_championnats to authenticated;

-- ---------- Calculs ----------
create or replace function public.points_place(p_voulue int, p_vraie int)
returns int language sql immutable set search_path = '' as $$
  select case when p_vraie is null then 0 when p_voulue = p_vraie then case when p_vraie = 1 then 5 else 3 end else greatest(0, 3 - abs(p_voulue - p_vraie)) end
$$;

-- Cases remplies, sur 22.
create or replace function public.prono_rempli(p public.pronos)
returns int language sql immutable set search_path = '' as $$
  select count(*)::int from unnest(p.haut || p.bas || p.cracks || array(select v ->> 'texte' from jsonb_array_elements(p.visions) v)) x where x <> ''
$$;

-- Le détail des points d'un prono : null tant que le vrai classement ou le verdict manque.
create or replace function public.points_prono(p public.pronos, p_reel text[])
returns jsonb language sql immutable set search_path = '' as $$
  with h as (select n, case when p_reel is not null then public.points_place(n::int, array_position(p_reel, x)) end as pts from unnest(p.haut) with ordinality t(x, n)),
  b as (select n, case when p_reel is not null then public.points_place((cardinality(p_reel) - 4 + n)::int, array_position(p_reel, x)) end as pts from unnest(p.bas) with ordinality t(x, n)),
  v as (select n, case when (p.verdicts ->> ('v' || (n - 1)))::boolean then (x ->> 'bonus')::int when p.verdicts ? ('v' || (n - 1)) then 0 end as pts from jsonb_array_elements(p.visions) with ordinality t(x, n)),
  c as (select n, case when (p.verdicts ->> ('c' || (n - 1)))::boolean then 2 when p.verdicts ? ('c' || (n - 1)) then 0 end as pts from unnest(p.cracks) with ordinality t(x, n))
  select jsonb_build_object('haut', (select jsonb_agg(pts order by n) from h), 'bas', (select jsonb_agg(pts order by n) from b),
    'visions', (select jsonb_agg(pts order by n) from v), 'cracks', (select jsonb_agg(pts order by n) from c),
    'total', (select coalesce(sum(pts), 0) from (select pts from h union all select pts from b union all select pts from v union all select pts from c) t))
$$;

-- Qui mène : championnats gagnés (à égalité, chacun le sien), puis points.
create or replace function public.classement_pronos(p_saison uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with t as (
    select c.id, c.reel, j.joueur, coalesce((public.points_prono(p, c.reel) ->> 'total')::int, 0) as total
    from public.pronos_saisons s cross join lateral unnest(s.joueurs) j(joueur)
    left join public.pronos_championnats c on c.saison_id = s.id
    left join public.pronos p on p.championnat_id = c.id and p.joueur_id = j.joueur
    where s.id = p_saison),
  m as (select t.*, max(total) over (partition by id) as haut from t)
  select coalesce(jsonb_agg(jsonb_build_object('joueur', joueur, 'titres', titres, 'points', points) order by titres desc, points desc), '[]')
  from (select joueur, count(*) filter (where reel is not null and total = haut and total > 0) as titres, sum(total) as points from m group by joueur) x
$$;

-- ---------- Préparer une saison ----------
-- La saison, verrouillée, si la personne l'a lancée ou possède le groupe.
create or replace function public.ma_saison_pronos(p_saison uuid)
returns public.pronos_saisons language plpgsql security definer set search_path = '' as $$
declare s public.pronos_saisons;
begin
  select * into s from public.pronos_saisons where id = p_saison for update;
  if not found then raise exception 'pronos_disparus'; end if;
  perform public.exiger_membre(s.groupe_id);
  if s.cree_par is distinct from auth.uid() and not public.est_proprietaire(s.groupe_id) then raise exception 'pronos_refuses'; end if;
  return s;
end;
$$;

-- p_championnats : [{ "id" (si déjà là), "nom", "equipes": [] }]. Retirer un joueur ou un championnat efface ses pronos ; une équipe retirée laisse une place vide.
create or replace function public.enregistrer_saison_pronos(p_groupe uuid, p_saison uuid, p_nom text, p_joueurs uuid[], p_limite timestamptz, p_championnats jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  s public.pronos_saisons;
  x jsonb;
  v_equipes text[];
  v_id uuid;
  v_gardes uuid[] := '{}';
  v_ordre int := 0;
begin
  perform public.exiger_membre(p_groupe);
  if p_limite is null or p_limite <= now() or p_limite > now() + interval '1 year' then raise exception 'pronos_date'; end if;
  if coalesce(cardinality(p_joueurs), 0) not between 2 and 20 or cardinality(p_joueurs) <> (select count(distinct j) from unnest(p_joueurs) j) then raise exception 'pronos_invalides'; end if;
  if (select count(*) from public.joueurs where id = any (p_joueurs) and groupe_id = p_groupe) <> cardinality(p_joueurs) then raise exception 'joueur_hors_groupe'; end if;
  if jsonb_typeof(p_championnats) is distinct from 'array' or jsonb_array_length(p_championnats) not between 1 and 10 then raise exception 'pronos_invalides'; end if;
  if p_saison is not null then
    s := public.ma_saison_pronos(p_saison);
    if s.groupe_id <> p_groupe then raise exception 'pronos_disparus'; end if;
    if s.limite is null or s.limite <= now() then raise exception 'pronos_fermes'; end if;
  end if;
  if exists (select 1 from public.pronos_saisons where groupe_id = p_groupe and nom = btrim(p_nom) and id is distinct from p_saison) then raise exception 'pronos_deja_la'; end if;
  if p_saison is null then
    insert into public.pronos_saisons (groupe_id, nom, joueurs, limite, cree_par) values (p_groupe, btrim(p_nom), p_joueurs, p_limite, auth.uid()) returning * into s;
  else
    update public.pronos_saisons set nom = btrim(p_nom), joueurs = p_joueurs, limite = p_limite where id = s.id;
    delete from public.pronos p using public.pronos_championnats c where c.id = p.championnat_id and c.saison_id = s.id and p.joueur_id <> all (p_joueurs);
  end if;
  for x in select value from jsonb_array_elements(p_championnats) loop
    v_ordre := v_ordre + 1;
    select array_agg(btrim(e) order by n) into v_equipes from jsonb_array_elements_text(x -> 'equipes') with ordinality t(e, n);
    if coalesce(cardinality(v_equipes), 0) not between 12 and 30 or cardinality(v_equipes) <> (select count(distinct e) from unnest(v_equipes) e)
       or exists (select 1 from unnest(v_equipes) e where char_length(e) not between 1 and 30) then raise exception 'pronos_equipes'; end if;
    update public.pronos_championnats set nom = btrim(x ->> 'nom'), equipes = v_equipes, ordre = v_ordre where id = (x ->> 'id')::uuid and saison_id = s.id returning id into v_id;
    if not found then
      insert into public.pronos_championnats (saison_id, groupe_id, ordre, nom, equipes) values (s.id, p_groupe, v_ordre, btrim(x ->> 'nom'), v_equipes) returning id into v_id;
    else
      update public.pronos set haut = array(select case when e = any (v_equipes) then e else '' end from unnest(haut) with ordinality t(e, n) order by n),
                               bas = array(select case when e = any (v_equipes) then e else '' end from unnest(bas) with ordinality t(e, n) order by n) where championnat_id = v_id;
    end if;
    v_gardes := v_gardes || v_id;
  end loop;
  delete from public.pronos_championnats where saison_id = s.id and id <> all (v_gardes);
  if p_saison is null then
    perform public.notifier((select array_agg(user_id) from public.joueurs where id = any (p_joueurs) and user_id is not null), 'Pronos foot ' || s.nom, 'À toi de remplir les tiens avant la date limite.', auth.uid());
  end if;
  return s.id;
end;
$$;

-- Les miens, ou ceux d'un joueur sans compte. Incomplet permis : on y revient jusqu'à la date limite.
create or replace function public.enregistrer_prono(p_championnat uuid, p_joueur uuid, p_haut text[], p_bas text[], p_visions jsonb, p_cracks text[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  c public.pronos_championnats;
  s public.pronos_saisons;
  v_choix text[] := array(select e from unnest(p_haut || p_bas) e where e <> '');
  v_visions jsonb;
begin
  select * into c from public.pronos_championnats where id = p_championnat;
  if not found then raise exception 'pronos_disparus'; end if;
  select * into s from public.pronos_saisons where id = c.saison_id for share;
  perform public.exiger_membre(s.groupe_id);
  if s.limite <= now() then raise exception 'pronos_fermes'; end if;
  if p_joueur <> all (s.joueurs) or not exists (select 1 from public.joueurs where id = p_joueur and (user_id is null or user_id = auth.uid())) then raise exception 'prono_pour_un_autre'; end if;
  if cardinality(v_choix) <> (select count(distinct e) from unnest(v_choix) e) or not v_choix <@ c.equipes
     or jsonb_typeof(p_visions) is distinct from 'array' or jsonb_array_length(p_visions) <> 6 then raise exception 'pronos_invalides'; end if;
  select jsonb_agg(jsonb_build_object('texte', left(btrim(coalesce(v ->> 'texte', '')), 200), 'bonus', case when btrim(coalesce(v ->> 'texte', '')) = '' then 1 else coalesce((v ->> 'bonus')::int, 1) end) order by n)
    into v_visions from jsonb_array_elements(p_visions) with ordinality t(v, n);
  if exists (select 1 from jsonb_array_elements(v_visions) v where (v ->> 'bonus')::int not in (1, 2, 4))
     or exists (select 1 from jsonb_array_elements(v_visions) v where (v ->> 'bonus')::int > 1 group by v ->> 'bonus' having count(*) > 1) then raise exception 'pronos_bonus'; end if;
  insert into public.pronos (championnat_id, joueur_id, haut, bas, visions, cracks, par)
    values (c.id, p_joueur, p_haut, p_bas, v_visions, array(select left(btrim(coalesce(x, '')), 60) from unnest(p_cracks) with ordinality t(x, n) order by n), auth.uid())
    on conflict (championnat_id, joueur_id) do update set haut = excluded.haut, bas = excluded.bas, visions = excluded.visions, cracks = excluded.cracks, par = excluded.par, maj_le = now();
end;
$$;

-- ---------- Suivre ----------
-- Le championnat, si sa saison est révélée et pas finie. N'importe quel membre tient les comptes ; on garde qui l'a fait en dernier.
create or replace function public.championnat_a_noter(p_championnat uuid)
returns public.pronos_championnats language plpgsql security definer set search_path = '' as $$
declare
  c public.pronos_championnats;
  s public.pronos_saisons;
begin
  select * into c from public.pronos_championnats where id = p_championnat for update;
  if not found then raise exception 'pronos_disparus'; end if;
  select * into s from public.pronos_saisons where id = c.saison_id;
  perform public.exiger_membre(s.groupe_id);
  if s.limite > now() then raise exception 'pronos_ouverts'; end if;
  if s.fini_le is not null then raise exception 'pronos_finis'; end if;
  update public.pronos_championnats set maj_par = auth.uid(), maj_le = now() where id = c.id;
  return c;
end;
$$;

create or replace function public.noter_championnat(p_championnat uuid, p_reel text[])
returns void language plpgsql security definer set search_path = '' as $$
declare c public.pronos_championnats := public.championnat_a_noter(p_championnat);
begin
  if p_reel is null or cardinality(p_reel) <> cardinality(c.equipes) or not p_reel @> c.equipes then raise exception 'pronos_invalides'; end if;
  update public.pronos_championnats set reel = p_reel where id = c.id;
end;
$$;

-- p_verdicts : { joueur: { "v0": true, "c1": null… } } ; null efface.
create or replace function public.juger_pronos(p_championnat uuid, p_verdicts jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  c public.pronos_championnats := public.championnat_a_noter(p_championnat);
  x record;
begin
  for x in select key::uuid as joueur, value as v from jsonb_each(p_verdicts) loop
    if exists (select 1 from jsonb_each(x.v) where key !~ '^(v[0-5]|c[0-3])$' or jsonb_typeof(value) not in ('boolean', 'null')) then raise exception 'pronos_invalides'; end if;
    update public.pronos set verdicts = jsonb_strip_nulls(verdicts || x.v) where championnat_id = c.id and joueur_id = x.joueur;
  end loop;
end;
$$;

-- Tout ce que la personne a le droit de voir, et rien d'autre.
create or replace function public.lire_pronos(p_saison uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  s public.pronos_saisons;
  v_ferme boolean;
begin
  select * into s from public.pronos_saisons where id = p_saison;
  if not found or not public.est_membre(s.groupe_id) then raise exception 'pronos_disparus'; end if;
  v_ferme := s.limite is null or s.limite <= now();
  return jsonb_build_object(
    'id', s.id, 'nom', s.nom, 'joueurs', s.joueurs, 'limite', s.limite, 'fini_le', s.fini_le, 'cree_par', s.cree_par, 'ferme', v_ferme,
    'classement', coalesce(s.palmares, case when v_ferme then public.classement_pronos(s.id) end),
    'championnats', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'nom', c.nom, 'equipes', c.equipes, 'reel', c.reel, 'maj_par', c.maj_par, 'maj_le', c.maj_le,
        'pronos', (select coalesce(jsonb_agg(jsonb_build_object('joueur', p.joueur_id, 'remplis', public.prono_rempli(p))
            || case when v_ferme or j.user_id = auth.uid() or (j.user_id is null and p.par = auth.uid())
               then jsonb_build_object('haut', p.haut, 'bas', p.bas, 'visions', p.visions, 'cracks', p.cracks, 'verdicts', p.verdicts, 'points', public.points_prono(p, c.reel)) else '{}' end), '[]')
          from public.pronos p join public.joueurs j on j.id = p.joueur_id where p.championnat_id = c.id)) order by c.ordre), '[]')
      from public.pronos_championnats c where c.saison_id = s.id));
end;
$$;

-- ---------- Finir, rouvrir, palmarès ----------
create or replace function public.finir_pronos(p_saison uuid, p_fini boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.pronos_saisons := public.ma_saison_pronos(p_saison);
begin
  if s.limite is null or s.limite > now() then raise exception 'pronos_ouverts'; end if;
  if p_fini and exists (select 1 from public.pronos_championnats where saison_id = s.id and reel is null) then raise exception 'pronos_incomplets'; end if;
  update public.pronos_saisons set palmares = case when p_fini then public.classement_pronos(s.id) end, fini_le = case when p_fini then now() end where id = s.id;
end;
$$;

-- Une année passée, notée à la main : [{ "joueur", "titres" (championnats gagnés), "points" }].
create or replace function public.enregistrer_palmares(p_groupe uuid, p_saison uuid, p_nom text, p_palmares jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  s public.pronos_saisons;
  v_joueurs uuid[];
  v_propre jsonb;
  v_id uuid;
begin
  perform public.exiger_membre(p_groupe);
  if jsonb_typeof(p_palmares) is distinct from 'array' or jsonb_array_length(p_palmares) not between 1 and 20 then raise exception 'pronos_invalides'; end if;
  select array_agg((x ->> 'joueur')::uuid), jsonb_agg(jsonb_build_object('joueur', x ->> 'joueur', 'titres', coalesce((x ->> 'titres')::int, 0), 'points', round(coalesce((x ->> 'points')::numeric, 0), 2)))
    into v_joueurs, v_propre from jsonb_array_elements(p_palmares) x;
  if cardinality(v_joueurs) <> (select count(distinct j) from unnest(v_joueurs) j)
     or exists (select 1 from jsonb_array_elements(v_propre) x where (x ->> 'titres')::int not between 0 and 20 or (x ->> 'points')::numeric not between 0 and 2000) then raise exception 'pronos_invalides'; end if;
  if (select count(*) from public.joueurs where id = any (v_joueurs) and groupe_id = p_groupe) <> cardinality(v_joueurs) then raise exception 'joueur_hors_groupe'; end if;
  if exists (select 1 from public.pronos_saisons where groupe_id = p_groupe and nom = btrim(p_nom) and id is distinct from p_saison) then raise exception 'pronos_deja_la'; end if;
  if p_saison is null then
    insert into public.pronos_saisons (groupe_id, nom, joueurs, palmares, cree_par, fini_le) values (p_groupe, btrim(p_nom), v_joueurs, v_propre, auth.uid(), now()) returning id into v_id;
    return v_id;
  end if;
  s := public.ma_saison_pronos(p_saison);
  if s.groupe_id <> p_groupe or s.limite is not null then raise exception 'pronos_refuses'; end if;
  update public.pronos_saisons set nom = btrim(p_nom), joueurs = v_joueurs, palmares = v_propre where id = s.id;
  return s.id;
end;
$$;

create or replace function public.supprimer_pronos(p_saison uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.pronos_saisons := public.ma_saison_pronos(p_saison);
begin
  delete from public.pronos_saisons where id = s.id;
end;
$$;

-- Un joueur inscrit à une saison ne s'efface pas, comme après un match.
create or replace function public.joueurs_en_pronos()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.groupes where id = old.groupe_id)
     and exists (select 1 from public.pronos_saisons where groupe_id = old.groupe_id and old.id = any (joueurs)) then raise exception 'deja_joue'; end if;
  return old;
end;
$$;
drop trigger if exists joueurs_en_pronos on public.joueurs;
create trigger joueurs_en_pronos before delete on public.joueurs for each row execute function public.joueurs_en_pronos();

-- ---------- Rappels : une semaine avant et la veille, à qui n'a pas fini ; puis quand tout est révélé ----------
create or replace function public.rappeler_pronos()
returns void language plpgsql security definer set search_path = '' as $$
declare
  s record;
  v_total int;
begin
  for s in select * from public.pronos_saisons where limite > now() - interval '1 day' and limite <= now() + interval '7 days' loop
    if s.limite <= now() then
      perform public.notifier((select array_agg(user_id) from public.joueurs where id = any (s.joueurs) and user_id is not null), 'Pronos foot ' || s.nom, 'C’est révélé : va voir ce que les autres ont mis.');
    elsif s.limite <= now() + interval '1 day' or s.limite > now() + interval '6 days' then
      select 22 * count(*) into v_total from public.pronos_championnats where saison_id = s.id;
      perform public.notifier((select array_agg(j.user_id) from public.joueurs j where j.id = any (s.joueurs) and j.user_id is not null
          and v_total > (select coalesce(sum(public.prono_rempli(p)), 0) from public.pronos p join public.pronos_championnats c on c.id = p.championnat_id where c.saison_id = s.id and p.joueur_id = j.id)),
        case when s.limite <= now() + interval '1 day' then 'Pronos foot : dernier jour' else 'Pronos foot : plus qu’une semaine' end, 'Il te reste des cases à remplir.');
    end if;
  end loop;
end;
$$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('bro-pronos', '0 10 * * *', 'select public.rappeler_pronos()');
  end if;
end $$;

-- ---------- Export : mes pronos ----------
create or replace function public.mes_pronos(p_groupe uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('saison', s.nom, 'limite', s.limite, 'palmares', s.palmares,
    'mes_pronos', (select jsonb_agg(jsonb_build_object('championnat', c.nom, 'premiers', p.haut, 'derniers', p.bas, 'visions', p.visions, 'cracks', p.cracks) order by c.ordre)
                   from public.pronos p join public.pronos_championnats c on c.id = p.championnat_id join public.joueurs j on j.id = p.joueur_id where c.saison_id = s.id and j.user_id = auth.uid())) order by s.nom), '[]')
  from public.pronos_saisons s where s.groupe_id = p_groupe and public.est_membre(p_groupe)
$$;
create or replace function public.exporter_mes_donnees()
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'application', 'B/ro',
    'exporte_le', now(),
    'compte', jsonb_build_object('id', auth.uid(), 'email', auth.jwt() ->> 'email'),
    'profil', (select to_jsonb(p) - 'avatar_chemin' from public.profils p where p.id = (select auth.uid())),
    'objectifs_de_l_annee', (select coalesce(jsonb_agg(to_jsonb(o) - 'user_id' order by o.cree_le), '[]') from public.objectifs_perso o where o.user_id = (select auth.uid())),
    'groupes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'groupe', jsonb_build_object('id', g.id, 'nom', g.nom, 'cree_le', g.cree_le),
        'joueurs', (select coalesce(jsonb_agg(jsonb_build_object('id', j.id, 'nom', j.nom, 'moi', j.user_id = (select auth.uid()))), '[]')
                    from public.v_joueurs j where j.groupe_id = g.id),
        'disciplines', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'nom', d.nom, 'mode', d.mode, 'unite', d.unite, 'categorie', d.categorie, 'archivee', d.archivee)), '[]')
                        from public.disciplines d where d.groupe_id = g.id),
        'resultats', (select coalesce(jsonb_agg(jsonb_build_object(
                        'id', r.id, 'discipline_id', r.discipline_id, 'statut', r.statut, 'joue_le', r.joue_le, 'photo', r.photo_chemin, 'enjeu', r.enjeu, 'tournoi_id', r.tournoi_id, 'tournoi_match', r.tournoi_match,
                        'camps', (select jsonb_agg(jsonb_build_object('rang', c.rang, 'score', c.score,
                                    'joueurs', (select jsonb_agg(cj.joueur_id) from public.camp_joueurs cj where cj.camp_id = c.id))
                                    order by c.numero)
                                  from public.camps c where c.resultat_id = r.id)) order by r.joue_le), '[]')
                      from public.resultats r where r.groupe_id = g.id),
        'performances', (select coalesce(jsonb_agg(jsonb_build_object(
                           'id', p.id, 'discipline_id', p.discipline_id, 'joueur_id', p.joueur_id, 'valeur', p.valeur, 'distance_km', p.distance_km, 'denivele_m', p.denivele_m, 'duree_s', p.duree_s,
                           'realise_le', p.realise_le, 'statut', p.statut, 'preuve', p.preuve_chemin) order by p.realise_le), '[]')
                         from public.performances p where p.groupe_id = g.id),
        'soirees', (select coalesce(jsonb_agg(jsonb_build_object('nom', s.nom, 'debut', s.debut, 'fin', s.fin) order by s.debut), '[]')
                    from public.soirees s where s.groupe_id = g.id),
        'paris', (select coalesce(jsonb_agg(jsonb_build_object(
                    'question', x.question, 'reponses', x.options, 'gage', x.gage, 'statut', x.statut, 'debut', x.debut, 'entre', x.entre, 'bonne_reponse', x.gagnante,
                    'choix', (select coalesce(jsonb_agg(jsonb_build_object('joueur_id', m.joueur_id, 'reponse', m.choix,
                                'gage_honore', m.gage_honore)), '[]') from public.mises m where m.pari_id = x.id))
                    order by x.cree_le), '[]')
                  from public.paris x where x.groupe_id = g.id),
        'defis', (select coalesce(jsonb_agg(jsonb_build_object(
                    'discipline_id', d.discipline_id, 'auteur_id', d.auteur_id, 'cible_id', d.cible_id, 'valeur', d.valeur,
                    'message', d.message, 'gage', d.gage, 'limite', d.limite, 'etat', d.etat, 'gage_honore', d.gage_honore)
                    order by d.cree_le), '[]')
                  from public.v_defis d where d.groupe_id = g.id),
        'objectifs', (select coalesce(jsonb_agg(jsonb_build_object(
                        'discipline_id', o.discipline_id, 'seuil', o.seuil, 'points', o.points,
                        'accepte_le', o.accepte_le, 'retire_le', o.retire_le) order by o.propose_le), '[]')
                      from public.objectifs o where o.groupe_id = g.id),
        'annonces', (select coalesce(jsonb_agg(jsonb_build_object(
                       'discipline_id', a.discipline_id, 'joueur_id', a.joueur_id, 'valeur', a.valeur, 'cree_le', a.cree_le, 'limite', a.limite, 'etat', a.etat) order by a.cree_le), '[]')
                     from public.v_annonces a where a.groupe_id = g.id),
        'gages', (select coalesce(jsonb_agg(i.texte order by i.cree_le), '[]') from public.idees_gages i where i.groupe_id = g.id),
        'tournois', (select coalesce(jsonb_agg(jsonb_build_object(
                       'id', t.id, 'discipline_id', t.discipline_id, 'formule', t.formule, 'camps', t.camps, 'cree_le', t.cree_le) order by t.cree_le), '[]')
                     from public.tournois t where t.groupe_id = g.id),
        'olympiades', (select coalesce(jsonb_agg(jsonb_build_object(
                         'nom', o.nom, 'debut', o.debut, 'fin', o.fin, 'participants', o.participants, 'equipes', o.equipes, 'close_le', o.close_le,
                         'epreuves', (select coalesce(jsonb_agg(jsonb_build_object('nom', e.nom, 'note', e.note, 'genre', e.genre, 'double', e.compte_double, 'animateur', e.animateur,
                                        'resultat_id', e.resultat_id, 'classement', e.classement) order by e.ordre), '[]')
                                      from public.epreuves e where e.olympiade_id = o.id)) order by o.debut), '[]')
                       from public.olympiades o where o.groupe_id = g.id),
        'concours', public.mes_concours(g.id),
        'pronos', public.mes_pronos(g.id),
        'mes_notes', (select coalesce(jsonb_agg(jsonb_build_object('texte', n.texte, 'photo', n.photo_chemin, 'cree_le', n.cree_le) order by n.cree_le), '[]')
                      from public.notes_partie n where n.groupe_id = g.id and n.auteur = (select auth.uid()))
      ) order by g.cree_le)
      from public.groupes g where public.est_membre(g.id)), '[]'::jsonb)
  )
  where auth.uid() is not null
$$;

-- ---------- Droits ----------
revoke execute on function public.points_place(int, int), public.prono_rempli(public.pronos), public.points_prono(public.pronos, text[]), public.classement_pronos(uuid), public.ma_saison_pronos(uuid),
  public.championnat_a_noter(uuid), public.joueurs_en_pronos(), public.rappeler_pronos() from public, anon, authenticated;
revoke execute on function public.enregistrer_saison_pronos(uuid, uuid, text, uuid[], timestamptz, jsonb), public.enregistrer_prono(uuid, uuid, text[], text[], jsonb, text[]), public.noter_championnat(uuid, text[]),
  public.juger_pronos(uuid, jsonb), public.lire_pronos(uuid), public.finir_pronos(uuid, boolean), public.enregistrer_palmares(uuid, uuid, text, jsonb), public.supprimer_pronos(uuid), public.mes_pronos(uuid) from public, anon;
grant execute on function public.enregistrer_saison_pronos(uuid, uuid, text, uuid[], timestamptz, jsonb), public.enregistrer_prono(uuid, uuid, text[], text[], jsonb, text[]), public.noter_championnat(uuid, text[]),
  public.juger_pronos(uuid, jsonb), public.lire_pronos(uuid), public.finir_pronos(uuid, boolean), public.enregistrer_palmares(uuid, uuid, text, jsonb), public.supprimer_pronos(uuid), public.mes_pronos(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('29_pronos.sql')
  on conflict (fichier) do update set applique_le = now();
