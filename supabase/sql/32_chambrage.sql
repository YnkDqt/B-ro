-- 32_chambrage.sql : « ton record est tombé », « ton titre est tombé », et les mots pour chambrer. À coller après 31.
-- Rejouable sans risque. Après ce fichier : mettre à jour l'Edge Function « notifier » (supabase/functions/notifier/index.ts).
--   * une notification peut mener à une page de l'app (lien) ; elle ne contient toujours qu'un titre et une phrase ;
--   * qui perd un record ou un titre de champion est prévenu, avec de quoi prendre sa revanche ;
--   * un mot s'écrit aussi sur un match ou une marque. Il se lit dans le groupe seul, 5 par jour et par personne au même endroit.

-- ---------- Notification avec un lien ----------
alter table public.notifications add column if not exists lien text;
alter table public.notifications drop constraint if exists notifications_lien;
alter table public.notifications add constraint notifications_lien check (lien like '/?%' and char_length(lien) <= 300);

create or replace function public.notifier_vers(p_users uuid[], p_titre text, p_texte text, p_lien text, p_auteur uuid default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, titre, texte, lien)
  select distinct u, left(p_titre, 60), left(p_texte, 160), p_lien
  from unnest(p_users) as u
  where u is not null and u is distinct from p_auteur
    and exists (select 1 from public.abonnements_push a where a.user_id = u)
$$;

-- Comptes encore actifs dans le groupe, parmi ces joueurs.
create or replace function public.comptes_de(p_groupe uuid, p_joueurs uuid[])
returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct j.user_id), '{}')
  from public.joueurs j join public.membres m on m.groupe_id = j.groupe_id and m.user_id = j.user_id and m.statut = 'actif'
  where j.groupe_id = p_groupe and j.id = any (p_joueurs)
$$;

-- ---------- Record perdu ----------
-- L'ancien tenant est prévenu même s'il vient de confirmer la marque lui-même : il a le bouton Revanche sous la main.
create or replace function public.push_record_perdu()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_avant uuid;
begin
  if new.statut <> 'confirme' or new.preuve_chemin is null or (old.statut = 'confirme' and old.preuve_chemin is not null) then return null; end if;
  if not exists (select 1 from public.v_records_historique h where h.id = new.id and h.en_cours) then return null; end if;
  select h.joueur_id into v_avant from public.v_records_historique h
    where h.discipline_id = new.discipline_id and h.id <> new.id order by h.saisi_le desc, h.id desc limit 1;
  if v_avant is null or v_avant = new.joueur_id then return null; end if;
  perform public.notifier_vers(public.comptes_de(new.groupe_id, array[v_avant]), 'Ton record est tombé',
    (select nom from public.v_joueurs where id = new.joueur_id) || ' te prend le record : ' || (select nom from public.disciplines where id = new.discipline_id) || '.',
    format('/?groupe=%s&page=fiche&id=%s&cible=%s', new.groupe_id, new.discipline_id, new.joueur_id));
  return null;
end;
$$;
drop trigger if exists performances_record_perdu on public.performances;
create trigger performances_record_perdu after update on public.performances for each row execute function public.push_record_perdu();

-- ---------- Titre perdu ----------
-- Le calcul des titres (20_ambiance.sql), pour tout un groupe ou un seul jeu, avec ou sans un match : la différence dit qui vient de perdre le sien.
create or replace function public.titres_calcul(p_groupe uuid, p_discipline uuid default null, p_sans uuid default null)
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
      and (p_discipline is null or x.discipline_id = p_discipline) and x.id is distinct from p_sans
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
create or replace function public.titres(p_groupe uuid)
returns table (discipline_id uuid, joueurs uuid[], resultat_id uuid, depuis timestamptz, defenses int, photo_chemin text)
language sql stable set search_path = '' as $$
  select * from public.titres_calcul(p_groupe)
$$;

create or replace function public.push_titre_perdu()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  r public.resultats;
  v_avant uuid[];
  v_apres uuid[];
begin
  if old.statut = 'confirme' or new.statut <> 'confirme' then return null; end if;
  select * into r from public.resultats where id = new.id;
  if not found or r.statut <> 'confirme' then return null; end if;
  select joueurs into v_avant from public.titres_calcul(r.groupe_id, r.discipline_id, r.id);
  select joueurs into v_apres from public.titres_calcul(r.groupe_id, r.discipline_id) t where t.resultat_id = r.id;
  if v_avant is null or v_apres is null then return null; end if;
  select array_agg(j) into v_avant from unnest(v_avant) j where j <> all (v_apres);
  if v_avant is null then return null; end if;
  perform public.notifier_vers(public.comptes_de(r.groupe_id, v_avant), 'Ton titre est tombé',
    (select string_agg(nom, ' et ' order by nom) from public.v_joueurs where id = any (v_apres))
      || case when cardinality(v_apres) > 1 then ' te prennent' else ' te prend' end || ' le titre de champion du monde : ' || (select nom from public.disciplines where id = r.discipline_id) || '.',
    format('/?groupe=%s&page=jeu&id=%s&cible=%s', r.groupe_id, r.discipline_id, v_apres[1]));
  return null;
end;
$$;
drop trigger if exists resultats_titre_perdu on public.resultats;
create constraint trigger resultats_titre_perdu after update on public.resultats
  deferrable initially deferred for each row execute function public.push_titre_perdu();

-- ---------- Chambrer sur un match ou une marque ----------
alter table public.mots alter column objectif_id drop not null;
alter table public.mots add column if not exists resultat_id uuid references public.resultats (id) on delete cascade;
alter table public.mots add column if not exists performance_id uuid references public.performances (id) on delete cascade;
alter table public.mots drop constraint if exists mots_un_sujet;
alter table public.mots add constraint mots_un_sujet check (num_nonnulls(objectif_id, resultat_id, performance_id) = 1);
alter table public.mots drop constraint if exists mots_texte_check;
alter table public.mots add constraint mots_texte_check check (char_length(texte) between 2 and 140 and texte = btrim(texte));
create index if not exists mots_resultat on public.mots (resultat_id);
create index if not exists mots_performance on public.mots (performance_id);
-- Une marque gardée pour soi cache aussi ses mots : la sous-requête passe par la RLS de « performances ».
drop policy if exists mots_lecture on public.mots;
create policy mots_lecture on public.mots for select to authenticated using (
  public.est_membre(groupe_id)
  and (objectif_id is null or public.voit_objectif(objectif_id))
  and (performance_id is null or exists (select 1 from public.performances p where p.id = performance_id)));

-- Les joueurs d'un match, ou celui d'une marque.
create or replace function public.joueurs_du_mot(p_resultat uuid, p_performance uuid)
returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(x.joueur_id), '{}') from (
    select joueur_id from public.camp_joueurs where resultat_id = p_resultat
    union select joueur_id from public.performances where id = p_performance) x
$$;

-- p_genre : 'match' ou 'marque'. Prévient les joueurs concernés et ceux qui ont déjà écrit là.
create or replace function public.chambrer(p_genre text, p_id uuid, p_texte text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_groupe uuid;
  v_jeu uuid;
  v_match uuid := case when p_genre = 'match' then p_id end;
  v_marque uuid := case when p_genre = 'marque' then p_id end;
  v_texte text := btrim(coalesce(p_texte, ''));
begin
  select groupe_id, discipline_id into v_groupe, v_jeu from public.resultats where id = v_match and statut <> 'annule'
  union all select groupe_id, discipline_id from public.performances where id = v_marque and statut <> 'annule' and not perso;
  if v_groupe is null or not public.est_membre(v_groupe) then raise exception 'mot_sans_sujet'; end if;
  if char_length(v_texte) not between 2 and 140 then raise exception 'mot_invalide'; end if;
  if (select count(*) from public.mots m where m.auteur = auth.uid() and m.cree_le > now() - interval '1 day'
      and (m.resultat_id = v_match or m.performance_id = v_marque)) >= 5 then
    raise exception 'trop_de_mots';
  end if;
  insert into public.mots (groupe_id, resultat_id, performance_id, auteur, texte) values (v_groupe, v_match, v_marque, auth.uid(), v_texte);
  perform public.notifier_vers(
    public.comptes_de(v_groupe, public.joueurs_du_mot(v_match, v_marque) || array(
      select j.id from public.mots m join public.joueurs j on j.groupe_id = v_groupe and j.user_id = m.auteur
      where m.resultat_id = v_match or m.performance_id = v_marque)),
    'Ça chambre : ' || (select nom from public.disciplines where id = v_jeu), public.pseudo_de(auth.uid()) || ' : ' || v_texte,
    format('/?groupe=%s&page=journal&genre=%s&id=%s', v_groupe, p_genre, p_id), auth.uid());
end;
$$;

-- Un mot s'efface par son auteur, par qui est visé (son objectif, son match, sa marque), ou par qui a créé le groupe.
create or replace function public.effacer_mot(p_mot uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.mots m where m.id = p_mot and public.est_membre(m.groupe_id) and (
    m.auteur = auth.uid() or public.est_mon_objectif(m.objectif_id) or public.est_proprietaire(m.groupe_id)
    or public.mon_joueur(m.groupe_id) = any (public.joueurs_du_mot(m.resultat_id, m.performance_id)));
  if not found then raise exception 'mot_refuse'; end if;
end;
$$;

-- ---------- Droits ----------
revoke execute on function public.notifier_vers(uuid[], text, text, text, uuid), public.comptes_de(uuid, uuid[]), public.push_record_perdu(),
  public.push_titre_perdu(), public.joueurs_du_mot(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.titres_calcul(uuid, uuid, uuid), public.titres(uuid), public.chambrer(text, uuid, text), public.effacer_mot(uuid) from public, anon;
grant execute on function public.titres_calcul(uuid, uuid, uuid), public.titres(uuid), public.chambrer(text, uuid, text), public.effacer_mot(uuid) to authenticated;

insert into public.migrations_appliquees (fichier) values ('32_chambrage.sql')
  on conflict (fichier) do update set applique_le = now();
