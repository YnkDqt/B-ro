-- 20_ambiance.sql : « Je vais le battre », photo d'une partie, enjeux et gages au hasard, titres. À coller après 19. Rejouable sans risque.
-- Règles :
--   * une annonce vise le record du groupe ; elle est tenue par une marque confirmée, faite avant la date, qui fait mieux ;
--   * n'importe quel membre ajoute la photo d'une partie (une seule) ; seul son auteur la retire ;
--   * l'enjeu se choisit avant la partie ; un gage surprise est tiré par la base à la fin, pour que personne ne le choisisse ;
--   * le titre d'un jeu se gagne comme une ceinture : il ne change de mains que si un tenant joue et ne finit pas premier.

-- ---------- « Je vais le battre » ----------
create table if not exists public.annonces (
  id            uuid primary key default gen_random_uuid(),
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  discipline_id uuid not null references public.disciplines (id) on delete cascade,
  joueur_id     uuid not null references public.joueurs (id) on delete cascade,
  tenant_id     uuid references public.joueurs (id) on delete set null,
  valeur        numeric(14, 3) not null,
  cree_le       timestamptz not null default now(),
  limite        timestamptz not null
);
create index if not exists annonces_groupe on public.annonces (groupe_id, cree_le desc);
alter table public.annonces enable row level security;
drop policy if exists annonces_lecture on public.annonces;
create policy annonces_lecture on public.annonces for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.annonces from anon, public, authenticated;
grant select on public.annonces to authenticated;

-- tenue_le : quand la marque qui tient parole a été faite. En cours tant que la date n'est pas passée ou qu'une marque attend un pote.
create or replace view public.v_annonces with (security_invoker = on) as
  select a.id, a.groupe_id, a.discipline_id, a.joueur_id, a.tenant_id, a.valeur, a.cree_le, a.limite, m.tenue_le,
         case when m.tenue_le is not null then 'tenue' when now() <= a.limite or coalesce(m.attend, false) then 'en_cours' else 'ratee' end as etat
  from public.annonces a
  join public.disciplines d on d.id = a.discipline_id
  left join lateral (
    select min(p.realise_le) filter (where p.statut = 'confirme') as tenue_le, bool_or(p.statut = 'en_attente') as attend
    from public.performances p
    where p.discipline_id = a.discipline_id and p.joueur_id = a.joueur_id and p.saisi_le >= a.cree_le and p.realise_le <= a.limite
      and p.realise_le >= a.cree_le - interval '1 day' and case when d.sens = 'min' then p.valeur < a.valeur else p.valeur > a.valeur end
  ) m on true;
grant select on public.v_annonces to authenticated;

create or replace function public.annoncer_record(p_discipline uuid, p_jours int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  d public.disciplines;
  v_moi uuid;
  v_record record;
  v_id uuid;
begin
  select * into d from public.disciplines where id = p_discipline and mode = 'performance' and not archivee;
  v_moi := public.mon_joueur(d.groupe_id);
  if v_moi is null then raise exception 'pas_membre'; end if;
  if p_jours is null or p_jours not between 1 and 366 then raise exception 'date_invalide'; end if;
  select joueur_id, valeur into v_record from public.v_records_historique where discipline_id = d.id and en_cours;
  if not found or v_record.joueur_id = v_moi then raise exception 'annonce_refusee'; end if;
  perform 1 from public.joueurs where id = v_moi for update;
  if exists (select 1 from public.v_annonces where discipline_id = d.id and joueur_id = v_moi and etat = 'en_cours') then raise exception 'annonce_deja_la'; end if;
  insert into public.annonces (groupe_id, discipline_id, joueur_id, tenant_id, valeur, limite)
    values (d.groupe_id, d.id, v_moi, v_record.joueur_id, v_record.valeur, now() + make_interval(days => p_jours)) returning id into v_id;
  perform public.notifier(public.membres_actifs(d.groupe_id), 'Record visé',
    (select nom from public.v_joueurs where id = v_moi) || ' veut battre ' || (select nom from public.v_joueurs where id = v_record.joueur_id) || ' : ' || d.nom || '.', auth.uid());
  return v_id;
end;
$$;

create or replace function public.retirer_annonce(p_annonce uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.annonces where id = p_annonce and joueur_id = public.mon_joueur(groupe_id);
  if not found then raise exception 'annonce_refusee'; end if;
end;
$$;

-- ---------- Photo d'une partie ----------
alter table public.resultats add column if not exists photo_chemin text unique;
alter table public.resultats add column if not exists photo_par uuid references auth.users (id) on delete set null;

-- Son auteur s'en va (compte supprimé, ou photo retirée) : il n'y a plus de photo.
create or replace function public.resultats_sans_photo()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.photo_chemin := null;
  return new;
end;
$$;
drop trigger if exists resultats_sans_photo on public.resultats;
create trigger resultats_sans_photo before update on public.resultats for each row
  when (old.photo_par is not null and new.photo_par is null) execute function public.resultats_sans_photo();

create or replace function public.ajouter_photo(p_resultat uuid, p_chemin text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.resultats;
begin
  select * into r from public.resultats where id = p_resultat and statut <> 'annule' for update;
  if not found or not public.est_membre(r.groupe_id) then raise exception 'pas_membre'; end if;
  if exists (select 1 from public.groupes where id = r.groupe_id and archive_le is not null) then raise exception 'groupe_archive'; end if;
  if r.photo_chemin is not null then raise exception 'photo_deja_la'; end if;
  if not public.preuve_valable(r.groupe_id, p_chemin) then raise exception 'preuve_invalide'; end if;
  update public.resultats set photo_chemin = p_chemin, photo_par = auth.uid() where id = p_resultat;
end;
$$;

-- Après suppression du fichier par l'API Storage.
create or replace function public.retirer_photo(p_resultat uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.resultats set photo_par = null where id = p_resultat and photo_par = auth.uid() and public.est_membre(groupe_id);
  if not found then raise exception 'photo_refusee'; end if;
end;
$$;

-- ---------- Les gages du groupe ----------
create table if not exists public.idees_gages (
  id         uuid primary key default gen_random_uuid(),
  groupe_id  uuid not null references public.groupes (id) on delete cascade,
  texte      text not null check (char_length(texte) between 2 and 140),
  ajoute_par uuid references auth.users (id) on delete set null,
  cree_le    timestamptz not null default now()
);
create unique index if not exists idees_gages_uniques on public.idees_gages (groupe_id, lower(texte));
alter table public.idees_gages enable row level security;
drop policy if exists idees_gages_lecture on public.idees_gages;
create policy idees_gages_lecture on public.idees_gages for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.idees_gages from anon, public, authenticated;
grant select on public.idees_gages to authenticated;

create or replace function public.ajouter_gage(p_groupe uuid, p_texte text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_texte text := btrim(regexp_replace(coalesce(p_texte, ''), '\s+', ' ', 'g'));
begin
  if not public.est_membre(p_groupe) then raise exception 'pas_membre'; end if;
  if char_length(v_texte) not between 2 and 140 then raise exception 'gage_invalide'; end if;
  perform 1 from public.groupes where id = p_groupe for update;
  if (select count(*) from public.idees_gages where groupe_id = p_groupe) >= 100 then raise exception 'trop_de_gages'; end if;
  insert into public.idees_gages (groupe_id, texte, ajoute_par) values (p_groupe, v_texte, auth.uid()) on conflict do nothing;
end;
$$;

create or replace function public.retirer_gage(p_gage uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.idees_gages where id = p_gage and public.est_membre(groupe_id);
  if not found then raise exception 'pas_membre'; end if;
end;
$$;

-- Une nouvelle édition garde la liste.
create or replace function public.groupes_garder_gages()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.idees_gages (groupe_id, texte, ajoute_par, cree_le) select new.id, texte, ajoute_par, cree_le from public.idees_gages where groupe_id = new.suite_de;
  return null;
end;
$$;
drop trigger if exists groupes_garder_gages on public.groupes;
create trigger groupes_garder_gages after insert on public.groupes for each row when (new.suite_de is not null) execute function public.groupes_garder_gages();

do $$
declare t text;
begin
  foreach t in array array['annonces', 'idees_gages'] loop
    execute format('drop trigger if exists aa_groupe_archive on public.%I', t);
    execute format('create trigger aa_groupe_archive before insert on public.%I for each row execute function public.refuser_si_archive()', t);
  end loop;
end $$;

-- ---------- L'enjeu d'une partie ----------
-- enjeu : { genre: chambres | addition | gage, gage: ce que doivent les derniers (absent pour les chambres) }.
alter table public.resultats add column if not exists enjeu jsonb;
alter table public.resultats add column if not exists gages_faits uuid[] not null default '{}';

create or replace function public.conclure_partie(p_partie uuid, p_discipline uuid, p_camps jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  p public.parties;
  v_genre text;
  v_gage text;
begin
  select * into p from public.parties where id = p_partie for update;
  if not found or not public.est_membre(p.groupe_id) then raise exception 'pas_membre'; end if;
  if p.statut = 'finie' then return p.resultat_id; end if;
  if p.statut <> 'en_cours' then raise exception 'partie_modifiee'; end if;
  p.resultat_id := public.saisir_resultat(p.groupe_id, p_discipline, p_camps);
  v_genre := p.etat ->> 'enjeu';
  if v_genre = 'addition' then v_gage := 'Payer l’addition'; end if;
  if v_genre = 'gage' then select texte into v_gage from public.idees_gages where groupe_id = p.groupe_id order by random() limit 1; end if;
  if v_genre = 'chambres' or v_gage is not null then
    update public.resultats set enjeu = jsonb_strip_nulls(jsonb_build_object('genre', v_genre, 'gage', v_gage)) where id = p.resultat_id;
  end if;
  update public.parties set statut = 'finie', resultat_id = p.resultat_id, maj_le = now() where id = p_partie;
  return p.resultat_id;
end;
$$;

-- Les derniers d'un match confirmé doivent le gage (personne si tout le monde est à égalité).
create or replace view public.v_gages with (security_invoker = on) as
  select 'pari'::text as source, p.id as source_id, p.groupe_id, m.joueur_id, p.gage, p.question as sujet,
         m.gage_honore as honore, p.resolu_le as le
  from public.paris p join public.mises m on m.pari_id = p.id
  where p.statut = 'resolu' and p.gage is not null and m.choix <> p.gagnante
  union all
  select 'defi', d.id, d.groupe_id, d.debiteur_id, d.gage, di.nom, d.gage_honore, d.limite
  from public.v_defis d join public.disciplines di on di.id = d.discipline_id
  where d.debiteur_id is not null and d.gage is not null
  union all
  select 'match', r.id, r.groupe_id, cj.joueur_id, r.enjeu ->> 'gage', di.nom, cj.joueur_id = any (r.gages_faits), r.joue_le
  from public.resultats r
  join public.disciplines di on di.id = r.discipline_id
  join public.camps c on c.resultat_id = r.id
  join public.camp_joueurs cj on cj.camp_id = c.id
  where r.statut = 'confirme' and r.enjeu ? 'gage' and c.rang > 1
    and c.rang = (select max(x.rang) from public.camps x where x.resultat_id = r.id);

create or replace function public.honorer_gage(p_source text, p_id uuid, p_joueur uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_groupe uuid;
begin
  select groupe_id into v_groupe from public.v_gages
    where source = p_source and source_id = p_id and joueur_id = p_joueur and not honore;
  if v_groupe is null or not public.est_membre(v_groupe) or public.mon_joueur(v_groupe) = p_joueur then
    raise exception 'gage_refuse';
  end if;
  if p_source = 'pari' then
    update public.mises set gage_honore = true where pari_id = p_id and joueur_id = p_joueur;
  elsif p_source = 'match' then
    update public.resultats set gages_faits = gages_faits || p_joueur where id = p_id;
  else
    update public.defis set gage_honore = true where id = p_id;
  end if;
end;
$$;

-- ---------- Titres ----------
-- Un tenant par jeu, depuis le match resultat_id. defenses : matchs joués depuis par un tenant sans perdre le titre.
create or replace function public.titres(p_groupe uuid)
returns table (discipline_id uuid, joueurs uuid[], resultat_id uuid, depuis timestamptz, defenses int, photo_chemin text)
language plpgsql stable set search_path = '' as $$
declare
  r record;
  v_jeu uuid;
begin
  for r in
    select x.discipline_id as jeu, x.id, x.joue_le, x.photo_chemin as photo,
           array_agg(cj.joueur_id order by c.numero, cj.joueur_id) as tous,
           array_agg(cj.joueur_id order by c.numero, cj.joueur_id) filter (where c.rang = 1) as premiers
    from public.resultats x
    join public.disciplines d on d.id = x.discipline_id and not d.archivee
    join public.camps c on c.resultat_id = x.id
    join public.camp_joueurs cj on cj.camp_id = c.id
    where x.groupe_id = p_groupe and x.statut = 'confirme'
    group by x.id order by x.discipline_id, x.joue_le, x.saisi_le, x.id
  loop
    if v_jeu is distinct from r.jeu then
      if v_jeu is not null then return next; end if;
      v_jeu := r.jeu;
      joueurs := null;
    elsif not (joueurs && r.tous) then
      continue;
    end if;
    -- Égalité générale, ou les mêmes premiers : le titre est défendu.
    if joueurs is not null and (cardinality(r.tous) = cardinality(r.premiers) or (joueurs <@ r.premiers and r.premiers <@ joueurs)) then
      defenses := defenses + 1;
      continue;
    end if;
    discipline_id := r.jeu; joueurs := r.premiers; resultat_id := r.id; depuis := r.joue_le; defenses := 0; photo_chemin := r.photo;
  end loop;
  if v_jeu is not null then return next; end if;
end;
$$;

-- ---------- Droits ----------
revoke execute on function public.resultats_sans_photo(), public.groupes_garder_gages() from public, anon, authenticated;
revoke execute on function public.annoncer_record(uuid, int), public.retirer_annonce(uuid), public.ajouter_photo(uuid, text), public.retirer_photo(uuid),
  public.ajouter_gage(uuid, text), public.retirer_gage(uuid), public.titres(uuid) from public, anon;
grant execute on function public.annoncer_record(uuid, int), public.retirer_annonce(uuid), public.ajouter_photo(uuid, text), public.retirer_photo(uuid),
  public.ajouter_gage(uuid, text), public.retirer_gage(uuid), public.titres(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('20_ambiance.sql')
  on conflict (fichier) do update set applique_le = now();
