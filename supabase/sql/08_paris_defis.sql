-- 08_paris_defis.sql : paris entre amis, défis à distance, gages. À coller après 07. Rejouable sans risque.
-- Jamais d'argent : un pari ou un défi peut porter un gage (texte libre), dû par les perdants.
-- Pari : une question, 2 à 6 réponses, chacun choisit avant la clôture. Un membre propose la bonne réponse,
-- un autre membre confirme (jamais validé tout seul) ; contester rouvre le pari.
-- Défi : un joueur en défie un autre avant une date limite. Performance : battre une valeur (par défaut le
-- meilleur temps ou score confirmé de l'auteur). Match : le premier résultat confirmé entre les deux décide.
-- L'issue se calcule depuis les résultats et performances confirmés (aucune saisie d'issue).

-- ---------- Tables ----------
create table if not exists public.paris (
  id           uuid primary key default gen_random_uuid(),
  groupe_id    uuid not null references public.groupes (id) on delete cascade,
  question     text not null check (char_length(question) between 3 and 140 and question = btrim(question)),
  options      text[] not null check (array_length(options, 1) between 2 and 6),
  gage         text check (char_length(gage) between 2 and 140),
  cree_par     uuid references auth.users (id) on delete set null,
  cree_le      timestamptz not null default now(),
  ferme_le     timestamptz not null,
  statut       text not null default 'ouvert' check (statut in ('ouvert', 'a_confirmer', 'resolu', 'annule')),
  gagnante     int check (gagnante between 1 and 6),
  resolu_par   uuid references auth.users (id) on delete set null,
  confirme_par uuid references auth.users (id) on delete set null,
  resolu_le    timestamptz,
  check ((statut in ('a_confirmer', 'resolu')) = (gagnante is not null))
);
create index if not exists paris_groupe on public.paris (groupe_id, cree_le desc);

create table if not exists public.mises (
  pari_id     uuid not null references public.paris (id) on delete cascade,
  groupe_id   uuid not null references public.groupes (id) on delete cascade,
  joueur_id   uuid not null references public.joueurs (id),
  choix       int not null check (choix between 1 and 6),
  mise_le     timestamptz not null default now(),
  gage_honore boolean not null default false,
  primary key (pari_id, joueur_id)
);

create table if not exists public.defis (
  id            uuid primary key default gen_random_uuid(),
  groupe_id     uuid not null references public.groupes (id) on delete cascade,
  discipline_id uuid not null references public.disciplines (id),
  auteur_id     uuid not null references public.joueurs (id),
  cible_id      uuid not null references public.joueurs (id),
  valeur        numeric(14, 3) check (valeur >= 0), -- performance : valeur à battre ; match : vide
  message       text check (char_length(message) <= 140),
  gage          text check (char_length(gage) between 2 and 140),
  limite        timestamptz not null,
  statut        text not null default 'propose' check (statut in ('propose', 'accepte', 'refuse', 'annule')),
  cree_le       timestamptz not null default now(),
  repondu_le    timestamptz,
  gage_honore   boolean not null default false,
  check (auteur_id <> cible_id)
);
create index if not exists defis_groupe on public.defis (groupe_id, cree_le desc);

-- ---------- RLS : lecture par les membres actifs ; écritures par fonctions seulement ----------
alter table public.paris enable row level security;
alter table public.mises enable row level security;
alter table public.defis enable row level security;
drop policy if exists paris_lecture on public.paris;
create policy paris_lecture on public.paris for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists mises_lecture on public.mises;
create policy mises_lecture on public.mises for select to authenticated using (public.est_membre(groupe_id));
drop policy if exists defis_lecture on public.defis;
create policy defis_lecture on public.defis for select to authenticated using (public.est_membre(groupe_id));
revoke all on public.paris, public.mises, public.defis from anon, public, authenticated;
grant select on public.paris, public.mises, public.defis to authenticated;

-- ---------- Outils ----------
-- Le joueur de la personne connectée dans un groupe où elle est membre actif.
create or replace function public.mon_joueur(p_groupe uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select j.id from public.joueurs j
  where j.groupe_id = p_groupe and j.user_id = (select auth.uid()) and public.est_membre(p_groupe)
$$;
revoke execute on function public.mon_joueur(uuid) from public, anon;
grant execute on function public.mon_joueur(uuid) to authenticated;

-- État d'un défi : propose, refuse, annule, expire, en_cours, reussi (la cible gagne), rate (l'auteur gagne), egalite.
-- Lit les tables avec les droits de l'appelant : un étranger n'obtient rien.
create or replace function public.etat_defi(p_defi uuid)
returns text language plpgsql stable set search_path = '' as $$
declare
  d public.defis;
  v_unite text;
  v_rang_a int;
  v_rang_c int;
begin
  select * into d from public.defis where id = p_defi;
  if not found then return null; end if;
  if d.statut in ('refuse', 'annule') then return d.statut; end if;
  if d.statut = 'propose' then return case when now() > d.limite then 'expire' else 'propose' end; end if;

  select unite into v_unite from public.disciplines where id = d.discipline_id;
  if v_unite is not null then
    -- Performance : une performance confirmée de la cible, réalisée dans la fenêtre, qui bat la valeur.
    if exists (select 1 from public.performances p
               where p.discipline_id = d.discipline_id and p.joueur_id = d.cible_id and p.statut = 'confirme'
                 and p.realise_le between d.cree_le and d.limite
                 and case when v_unite = 'temps' then p.valeur < d.valeur else p.valeur > d.valeur end) then
      return 'reussi';
    end if;
    if now() <= d.limite or exists (select 1 from public.performances p
               where p.discipline_id = d.discipline_id and p.joueur_id = d.cible_id and p.statut = 'en_attente'
                 and p.realise_le between d.cree_le and d.limite
                 and case when v_unite = 'temps' then p.valeur < d.valeur else p.valeur > d.valeur end) then
      return 'en_cours';
    end if;
    return 'rate';
  end if;

  -- Match : le premier résultat confirmé de la fenêtre où les deux sont dans des camps différents.
  select ca.rang, cc.rang into v_rang_a, v_rang_c
  from public.resultats r
  join public.camp_joueurs ja on ja.resultat_id = r.id and ja.joueur_id = d.auteur_id
  join public.camp_joueurs jc on jc.resultat_id = r.id and jc.joueur_id = d.cible_id and jc.camp_id <> ja.camp_id
  join public.camps ca on ca.id = ja.camp_id
  join public.camps cc on cc.id = jc.camp_id
  where r.discipline_id = d.discipline_id and r.statut = 'confirme' and r.joue_le between d.cree_le and d.limite
  order by r.joue_le, r.saisi_le
  limit 1;
  if found then
    return case when v_rang_c < v_rang_a then 'reussi' when v_rang_c > v_rang_a then 'rate' else 'egalite' end;
  end if;
  if now() <= d.limite or exists (select 1 from public.resultats r
             join public.camp_joueurs ja on ja.resultat_id = r.id and ja.joueur_id = d.auteur_id
             join public.camp_joueurs jc on jc.resultat_id = r.id and jc.joueur_id = d.cible_id and jc.camp_id <> ja.camp_id
             where r.discipline_id = d.discipline_id and r.statut in ('en_attente', 'conteste')
               and r.joue_le between d.cree_le and d.limite) then
    return 'en_cours';
  end if;
  return 'expire';
end;
$$;
revoke execute on function public.etat_defi(uuid) from public, anon;
grant execute on function public.etat_defi(uuid) to authenticated;

-- ---------- Vues ----------
create or replace view public.v_defis with (security_invoker = on) as
  select x.*, case x.etat when 'reussi' then x.auteur_id when 'rate' then x.cible_id end as debiteur_id
  from (select d.*, public.etat_defi(d.id) as etat from public.defis d) x;

-- Gages dus : perdants des paris résolus et des défis terminés, quand un gage était prévu.
create or replace view public.v_gages with (security_invoker = on) as
  select 'pari'::text as source, p.id as source_id, p.groupe_id, m.joueur_id, p.gage, p.question as sujet,
         m.gage_honore as honore, p.resolu_le as le
  from public.paris p join public.mises m on m.pari_id = p.id
  where p.statut = 'resolu' and p.gage is not null and m.choix <> p.gagnante
  union all
  select 'defi', d.id, d.groupe_id, d.debiteur_id, d.gage, di.nom, d.gage_honore, d.limite
  from public.v_defis d join public.disciplines di on di.id = d.discipline_id
  where d.debiteur_id is not null and d.gage is not null;

grant select on public.v_defis, public.v_gages to authenticated;

-- ---------- Paris : actions ----------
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
  if p_ferme_le is null or p_ferme_le <= now() or p_ferme_le > now() + interval '1 year' then
    raise exception 'date_invalide';
  end if;
  insert into public.paris (groupe_id, question, options, gage, cree_par, ferme_le)
    values (p_groupe, btrim(p_question), v_options, nullif(btrim(p_gage), ''), auth.uid(), p_ferme_le)
    returning id into v_id;
  return v_id;
end;
$$;

-- Choisir (ou changer) sa réponse tant que le pari est ouvert.
create or replace function public.miser(p_pari uuid, p_choix int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.paris;
  v_joueur uuid;
begin
  select * into p from public.paris where id = p_pari;
  v_joueur := public.mon_joueur(p.groupe_id);
  if not found or v_joueur is null then raise exception 'pas_membre'; end if;
  if p.statut <> 'ouvert' or now() >= p.ferme_le then raise exception 'pari_ferme'; end if;
  if p_choix is null or p_choix < 1 or p_choix > array_length(p.options, 1) then raise exception 'choix_invalide'; end if;
  insert into public.mises (pari_id, groupe_id, joueur_id, choix) values (p_pari, p.groupe_id, v_joueur, p_choix)
    on conflict (pari_id, joueur_id) do update set choix = excluded.choix, mise_le = now();
end;
$$;

-- Un membre propose la bonne réponse ; le pari se ferme et attend la confirmation d'un autre membre.
create or replace function public.resoudre_pari(p_pari uuid, p_gagnante int)
returns void language plpgsql security definer set search_path = '' as $$
declare p public.paris;
begin
  select * into p from public.paris where id = p_pari for update;
  if not found or not public.est_membre(p.groupe_id) then raise exception 'pas_membre'; end if;
  if p.statut <> 'ouvert' then raise exception 'pari_pas_ouvert'; end if;
  if p_gagnante is null or p_gagnante < 1 or p_gagnante > array_length(p.options, 1) then raise exception 'choix_invalide'; end if;
  update public.paris set statut = 'a_confirmer', gagnante = p_gagnante, resolu_par = auth.uid(), resolu_le = now(),
    ferme_le = least(ferme_le, now())
    where id = p_pari;
end;
$$;

create or replace function public.confirmer_pari(p_pari uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.paris set statut = 'resolu', confirme_par = auth.uid(), resolu_le = now()
    where id = p_pari and statut = 'a_confirmer' and resolu_par is distinct from auth.uid() and public.est_membre(groupe_id);
  if not found then raise exception 'confirmation_pari_refusee'; end if;
end;
$$;

-- Contester une réponse proposée : le pari revient « ouvert » (les choix restent, la clôture est passée).
create or replace function public.contester_pari(p_pari uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.paris set statut = 'ouvert', gagnante = null, resolu_par = null, resolu_le = null
    where id = p_pari and statut = 'a_confirmer' and resolu_par is distinct from auth.uid() and public.est_membre(groupe_id);
  if not found then raise exception 'confirmation_pari_refusee'; end if;
end;
$$;

create or replace function public.annuler_pari(p_pari uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.paris set statut = 'annule', gagnante = null
    where id = p_pari and cree_par = auth.uid() and statut in ('ouvert', 'a_confirmer') and public.est_membre(groupe_id);
  if not found then raise exception 'annulation_pari_refusee'; end if;
end;
$$;

-- ---------- Défis : actions ----------
create or replace function public.lancer_defi(p_groupe uuid, p_discipline uuid, p_cible uuid, p_limite timestamptz,
  p_valeur numeric default null, p_message text default null, p_gage text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_auteur uuid := public.mon_joueur(p_groupe);
  v_unite text;
  v_valeur numeric := p_valeur;
  v_id uuid;
begin
  if v_auteur is null then raise exception 'pas_membre'; end if;
  select unite into v_unite from public.disciplines where id = p_discipline and groupe_id = p_groupe and not archivee;
  if not found then raise exception 'discipline_invalide'; end if;
  if p_cible = v_auteur or not exists (
       select 1 from public.joueurs j join public.membres m on m.groupe_id = j.groupe_id and m.user_id = j.user_id
       where j.id = p_cible and j.groupe_id = p_groupe and m.statut = 'actif') then
    raise exception 'cible_invalide';
  end if;
  if p_limite is null or p_limite <= now() or p_limite > now() + interval '1 year' then raise exception 'date_invalide'; end if;
  if v_unite is null then
    v_valeur := null;
  elsif v_valeur is null then
    select case when v_unite = 'temps' then min(valeur) else max(valeur) end into v_valeur
      from public.performances where discipline_id = p_discipline and joueur_id = v_auteur and statut = 'confirme';
    if v_valeur is null then raise exception 'valeur_requise'; end if;
  elsif v_valeur < 0 then
    raise exception 'valeur_invalide';
  end if;
  insert into public.defis (groupe_id, discipline_id, auteur_id, cible_id, valeur, message, gage, limite)
    values (p_groupe, p_discipline, v_auteur, p_cible, v_valeur, nullif(btrim(p_message), ''), nullif(btrim(p_gage), ''), p_limite)
    returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.repondre_defi(p_defi uuid, p_accepte boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare d public.defis;
begin
  select * into d from public.defis where id = p_defi for update;
  if not found or public.mon_joueur(d.groupe_id) is distinct from d.cible_id then raise exception 'reponse_refusee'; end if;
  if d.statut <> 'propose' or now() > d.limite then raise exception 'defi_plus_propose'; end if;
  update public.defis set statut = case when p_accepte then 'accepte' else 'refuse' end, repondu_le = now() where id = p_defi;
end;
$$;

-- L'auteur retire son défi tant qu'il n'est pas joué.
create or replace function public.annuler_defi(p_defi uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare d public.defis;
begin
  select * into d from public.defis where id = p_defi for update;
  if not found or public.mon_joueur(d.groupe_id) is distinct from d.auteur_id then raise exception 'annulation_defi_refusee'; end if;
  if public.etat_defi(p_defi) not in ('propose', 'en_cours') then raise exception 'annulation_defi_refusee'; end if;
  update public.defis set statut = 'annule' where id = p_defi;
end;
$$;

-- ---------- Gages ----------
-- Un gage est marqué « honoré » par un autre membre que celui qui le doit.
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
  else
    update public.defis set gage_honore = true where id = p_id;
  end if;
end;
$$;

revoke execute on function public.creer_pari(uuid, text, text[], timestamptz, text), public.miser(uuid, int),
  public.resoudre_pari(uuid, int), public.confirmer_pari(uuid), public.contester_pari(uuid), public.annuler_pari(uuid),
  public.lancer_defi(uuid, uuid, uuid, timestamptz, numeric, text, text), public.repondre_defi(uuid, boolean),
  public.annuler_defi(uuid), public.honorer_gage(text, uuid, uuid) from public, anon;
grant execute on function public.creer_pari(uuid, text, text[], timestamptz, text), public.miser(uuid, int),
  public.resoudre_pari(uuid, int), public.confirmer_pari(uuid), public.contester_pari(uuid), public.annuler_pari(uuid),
  public.lancer_defi(uuid, uuid, uuid, timestamptz, numeric, text, text), public.repondre_defi(uuid, boolean),
  public.annuler_defi(uuid), public.honorer_gage(text, uuid, uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('08_paris_defis.sql')
  on conflict (fichier) do update set applique_le = now();
