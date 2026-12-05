-- 05_elo.sql : Elo calculé en base, classements par discipline, général de saison. À coller après 04.
-- Rejouable sans risque : il recalcule aussi tous les Elo existants.
-- Règles :
--   * départ 1000, K = 32 ; Elo d'un camp = moyenne de ses joueurs ; chaque joueur du camp reçoit la variation du camp ;
--   * 3 camps ou plus : chaque paire de camps compte comme un match, variation divisée par (nombre de camps − 1) ;
--   * même rang = égalité (0,5) ; le score des perdants n'a aucun effet ;
--   * Elo des paires : par clé de camp (camps de 2 joueurs ou plus) ;
--   * ordre de calcul : date de jeu, puis date de saisie (départage des ex æquo) ;
--   * seuls les résultats confirmés comptent ; tout est recalculé pour la discipline à chaque changement.

create table if not exists public.elo_variations (
  resultat_id   uuid not null references public.resultats (id) on delete cascade,
  joueur_id     uuid not null references public.joueurs (id) on delete cascade,
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  discipline_id uuid not null references public.disciplines (id) on delete cascade,
  joue_le       timestamptz not null,
  avant         numeric(8, 2) not null,
  apres         numeric(8, 2) not null,
  delta         numeric(7, 2) not null,
  primary key (resultat_id, joueur_id)
);
create index if not exists elo_variations_groupe on public.elo_variations (groupe_id, joue_le);

create table if not exists public.elo_joueurs (
  discipline_id uuid not null references public.disciplines (id) on delete cascade,
  joueur_id     uuid not null references public.joueurs (id) on delete cascade,
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  valeur        numeric(8, 2) not null,
  nb            int not null,
  primary key (discipline_id, joueur_id)
);

create table if not exists public.elo_paires (
  discipline_id uuid not null references public.disciplines (id) on delete cascade,
  cle           text not null,
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  valeur        numeric(8, 2) not null,
  nb            int not null,
  primary key (discipline_id, cle)
);

alter table public.elo_variations enable row level security;
alter table public.elo_joueurs enable row level security;
alter table public.elo_paires enable row level security;
drop policy if exists elo_variations_lecture on public.elo_variations;
create policy elo_variations_lecture on public.elo_variations for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists elo_joueurs_lecture on public.elo_joueurs;
create policy elo_joueurs_lecture on public.elo_joueurs for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists elo_paires_lecture on public.elo_paires;
create policy elo_paires_lecture on public.elo_paires for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.elo_variations, public.elo_joueurs, public.elo_paires from anon, public, authenticated;
grant select on public.elo_variations, public.elo_joueurs, public.elo_paires to authenticated;

create or replace function public.recalculer_elo(p_discipline uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  k constant float8 := 32;
  v_groupe uuid;
  v_elo jsonb := '{}';
  v_nb jsonb := '{}';
  v_paires jsonb := '{}';
  v_nbp jsonb := '{}';
  r record;
  v_camps jsonb;
  v_n int;
  a jsonb;
  b jsonb;
  s float8;
  v_d float8;
  v_dp float8;
  v_deltas float8[];
  v_deltasp float8[];
  v_j text;
  v_avant float8;
  i int;
  j int;
begin
  select groupe_id into v_groupe from public.disciplines where id = p_discipline;
  if v_groupe is null then return; end if;

  for r in
    select id, joue_le from public.resultats
    where discipline_id = p_discipline and statut = 'confirme'
    order by joue_le, saisi_le, id
  loop
    select jsonb_agg(jsonb_build_object(
             'rang', x.rang, 'cle', x.cle, 'taille', x.taille, 'joueurs', x.joueurs, 'moy', x.moy,
             'paire', coalesce((v_paires ->> x.cle)::float8, 1000)) order by x.numero)
      into v_camps
    from (
      select c.numero, c.rang, c.cle, count(*) as taille, jsonb_agg(cj.joueur_id) as joueurs,
             avg(coalesce((v_elo ->> cj.joueur_id::text)::float8, 1000)) as moy
      from public.camps c join public.camp_joueurs cj on cj.camp_id = c.id
      where c.resultat_id = r.id
      group by c.id, c.numero, c.rang, c.cle
    ) x;
    v_n := coalesce(jsonb_array_length(v_camps), 0);
    continue when v_n < 2;

    v_deltas := '{}';
    v_deltasp := '{}';
    for i in 0 .. v_n - 1 loop
      a := v_camps -> i;
      v_d := 0;
      v_dp := 0;
      for j in 0 .. v_n - 1 loop
        continue when i = j;
        b := v_camps -> j;
        s := case when (a ->> 'rang')::int < (b ->> 'rang')::int then 1
                  when (a ->> 'rang')::int = (b ->> 'rang')::int then 0.5 else 0 end;
        v_d := v_d + k * (s - 1 / (1 + power(10, ((b ->> 'moy')::float8 - (a ->> 'moy')::float8) / 400)));
        v_dp := v_dp + k * (s - 1 / (1 + power(10, (
                  (case when (b ->> 'taille')::int > 1 then (b ->> 'paire')::float8 else (b ->> 'moy')::float8 end)
                - (case when (a ->> 'taille')::int > 1 then (a ->> 'paire')::float8 else (a ->> 'moy')::float8 end)) / 400)));
      end loop;
      v_deltas := v_deltas || (v_d / (v_n - 1));
      v_deltasp := v_deltasp || (v_dp / (v_n - 1));
    end loop;

    -- Application simultanée des variations.
    for i in 0 .. v_n - 1 loop
      a := v_camps -> i;
      for v_j in select jsonb_array_elements_text(a -> 'joueurs') loop
        v_avant := coalesce((v_elo ->> v_j)::float8, 1000);
        v_elo := jsonb_set(v_elo, array[v_j], to_jsonb(v_avant + v_deltas[i + 1]));
        v_nb := jsonb_set(v_nb, array[v_j], to_jsonb(coalesce((v_nb ->> v_j)::int, 0) + 1));
        insert into public.elo_variations (resultat_id, joueur_id, groupe_id, discipline_id, joue_le, avant, apres, delta)
          values (r.id, v_j::uuid, v_groupe, p_discipline, r.joue_le, round(v_avant::numeric, 2),
                  round((v_avant + v_deltas[i + 1])::numeric, 2), round(v_deltas[i + 1]::numeric, 2))
          on conflict (resultat_id, joueur_id) do update
            set joue_le = excluded.joue_le, avant = excluded.avant, apres = excluded.apres, delta = excluded.delta;
      end loop;
      if (a ->> 'taille')::int > 1 then
        v_paires := jsonb_set(v_paires, array[a ->> 'cle'], to_jsonb((a ->> 'paire')::float8 + v_deltasp[i + 1]));
        v_nbp := jsonb_set(v_nbp, array[a ->> 'cle'], to_jsonb(coalesce((v_nbp ->> (a ->> 'cle'))::int, 0) + 1));
      end if;
    end loop;
  end loop;

  -- Variations de résultats qui ne sont plus confirmés (corrigés, contestés).
  delete from public.elo_variations v
    where v.discipline_id = p_discipline
      and not exists (select 1 from public.resultats r2 where r2.id = v.resultat_id and r2.statut = 'confirme');

  insert into public.elo_joueurs (discipline_id, joueur_id, groupe_id, valeur, nb)
    select p_discipline, e.key::uuid, v_groupe, round(e.value::text::numeric, 2), (v_nb ->> e.key)::int
    from jsonb_each(v_elo) e
    on conflict (discipline_id, joueur_id) do update set valeur = excluded.valeur, nb = excluded.nb;
  delete from public.elo_joueurs where discipline_id = p_discipline and not (v_elo ? joueur_id::text);

  insert into public.elo_paires (discipline_id, cle, groupe_id, valeur, nb)
    select p_discipline, e.key, v_groupe, round(e.value::text::numeric, 2), (v_nbp ->> e.key)::int
    from jsonb_each(v_paires) e
    on conflict (discipline_id, cle) do update set valeur = excluded.valeur, nb = excluded.nb;
  delete from public.elo_paires where discipline_id = p_discipline and not (v_paires ? cle);
end;
$$;
revoke execute on function public.recalculer_elo(uuid) from public, anon, authenticated;

create or replace function public.resultats_elo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.statut = 'confirme' or new.statut = 'confirme' then
    perform public.recalculer_elo(new.discipline_id);
  end if;
  return null;
end;
$$;
revoke execute on function public.resultats_elo() from public, anon, authenticated;
drop trigger if exists resultats_elo on public.resultats;
create trigger resultats_elo after update on public.resultats for each row execute function public.resultats_elo();

-- ---------- Vues (droits de la personne qui lit) ----------
create or replace view public.v_classements with (security_invoker = on) as
  select e.groupe_id, e.discipline_id, e.joueur_id, j.nom, j.actif, e.valeur, e.nb,
         (select v.delta from public.elo_variations v
           where v.joueur_id = e.joueur_id and v.discipline_id = e.discipline_id
           order by v.joue_le desc limit 1) as dernier_delta
  from public.elo_joueurs e join public.v_joueurs j on j.id = e.joueur_id;

-- Général de saison (trimestre civil, heure de Paris) : somme des variations, classé à partir de 3 résultats.
create or replace view public.v_saison with (security_invoker = on) as
  select v.groupe_id, v.joueur_id, j.nom, j.actif, sum(v.delta) as total, count(*)::int as nb, count(*) >= 3 as classe
  from public.elo_variations v join public.v_joueurs j on j.id = v.joueur_id
  where v.joue_le >= (date_trunc('quarter', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris')
  group by v.groupe_id, v.joueur_id, j.nom, j.actif;

revoke all on public.v_classements, public.v_saison from anon, public;
grant select on public.v_classements, public.v_saison to authenticated;

-- Recalcul de tout l'existant.
select public.recalculer_elo(d.id) from public.disciplines d;

insert into public.migrations_appliquees (fichier) values ('05_elo.sql')
  on conflict (fichier) do update set applique_le = now();
