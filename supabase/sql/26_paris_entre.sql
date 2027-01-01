-- 26 : un pari peut se faire avec quelques personnes seulement, et avoir commencé avant d'être noté ici. À coller après 25. Rejouable sans risque.
-- entre : les joueurs concernés, l'auteur compris ; vide = tout le groupe. Le groupe voit le pari, seuls les concernés y répondent et le tranchent.
alter table public.paris add column if not exists entre uuid[];
-- debut : le jour où il a vraiment commencé, s'il date d'avant ; vide = le jour où il est noté.
alter table public.paris add column if not exists debut date;

create or replace function public.dans_pari(p_groupe uuid, p_entre uuid[])
returns boolean language sql stable set search_path = '' as $$
  select public.est_membre(p_groupe) and (p_entre is null or public.mon_joueur(p_groupe) = any (p_entre))
$$;

-- Les comptes à prévenir : tout le groupe, ou seulement les concernés qui ont un compte.
create or replace function public.comptes_pari(p_groupe uuid, p_entre uuid[])
returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(m.user_id), '{}') from public.membres m
  where m.groupe_id = p_groupe and m.statut = 'actif' and (p_entre is null or exists (
    select 1 from public.joueurs j where j.groupe_id = p_groupe and j.user_id = m.user_id and j.id = any (p_entre)))
$$;

/* p_ferme_le : la date du verdict. p_mises : { joueur: numéro de réponse }, pour soi et pour les potes sans compte du pari,
   qui ne peuvent pas répondre eux-mêmes. Les numéros suivent p_options une fois nettoyées. */
drop function if exists public.creer_pari(uuid, text, text[], timestamptz, text);
create or replace function public.creer_pari(p_groupe uuid, p_question text, p_options text[], p_ferme_le timestamptz,
  p_gage text default null, p_entre uuid[] default null, p_mises jsonb default '{}', p_debut date default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_options text[];
  v_moi uuid := public.mon_joueur(p_groupe);
  v_entre uuid[];
  v_id uuid;
  x record;
begin
  if v_moi is null then raise exception 'pas_membre'; end if;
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
  if p_debut > (now() at time zone 'Europe/Paris')::date or p_debut < now() - interval '50 years' then raise exception 'debut_invalide'; end if;
  if p_entre is not null then
    select array_agg(distinct e) into v_entre from unnest(p_entre || v_moi) e;
    if cardinality(v_entre) < 2 or exists (
      select 1 from unnest(v_entre) e where not exists (
        select 1 from public.v_joueurs j where j.id = e and j.groupe_id = p_groupe and j.actif)) then
      raise exception 'pari_avec_qui';
    end if;
  end if;
  insert into public.paris (groupe_id, question, options, gage, cree_par, ferme_le, verdict_le, entre, debut)
    values (p_groupe, btrim(p_question), v_options, nullif(btrim(p_gage), ''), auth.uid(),
      case when p_ferme_le > now() + interval '31 days' then now() + interval '30 days' else p_ferme_le end, p_ferme_le, v_entre, p_debut)
    returning id into v_id;
  for x in select key::uuid as joueur, value::int as choix from jsonb_each_text(coalesce(p_mises, '{}')) loop
    if x.choix is null or x.choix not between 1 and array_length(v_options, 1) then raise exception 'choix_invalide'; end if;
    if x.joueur <> v_moi and not (x.joueur = any (coalesce(v_entre, '{}'))
       and exists (select 1 from public.joueurs j where j.id = x.joueur and j.user_id is null)) then
      raise exception 'mise_refusee';
    end if;
    insert into public.mises (pari_id, groupe_id, joueur_id, choix) values (v_id, p_groupe, x.joueur, x.choix);
  end loop;
  return v_id;
end;
$$;

create or replace function public.miser(p_pari uuid, p_choix int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.paris;
  v_joueur uuid;
begin
  select * into p from public.paris where id = p_pari;
  v_joueur := public.mon_joueur(p.groupe_id);
  if not found or v_joueur is null then raise exception 'pas_membre'; end if;
  if not public.dans_pari(p.groupe_id, p.entre) then raise exception 'pari_entre_eux'; end if;
  if p.statut <> 'ouvert' or now() >= p.ferme_le then raise exception 'pari_ferme'; end if;
  if p_choix is null or p_choix < 1 or p_choix > array_length(p.options, 1) then raise exception 'choix_invalide'; end if;
  insert into public.mises (pari_id, groupe_id, joueur_id, choix) values (p_pari, p.groupe_id, v_joueur, p_choix)
    on conflict (pari_id, joueur_id) do update set choix = excluded.choix, mise_le = now();
end;
$$;

-- Seul concerné à avoir un compte : la réponse compte tout de suite.
create or replace function public.resoudre_pari(p_pari uuid, p_gagnante int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.paris;
  v_seul boolean;
begin
  select * into p from public.paris where id = p_pari for update;
  if not found or not public.est_membre(p.groupe_id) then raise exception 'pas_membre'; end if;
  if not public.dans_pari(p.groupe_id, p.entre) then raise exception 'pari_entre_eux'; end if;
  if p.statut <> 'ouvert' then raise exception 'pari_pas_ouvert'; end if;
  if p_gagnante is null or p_gagnante < 1 or p_gagnante > array_length(p.options, 1) then raise exception 'choix_invalide'; end if;
  v_seul := cardinality(public.comptes_pari(p.groupe_id, p.entre)) = 1;
  update public.paris set statut = case when v_seul then 'resolu' else 'a_confirmer' end, gagnante = p_gagnante,
    resolu_par = auth.uid(), resolu_le = now(), ferme_le = least(ferme_le, now())
    where id = p_pari;
end;
$$;

create or replace function public.confirmer_pari(p_pari uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.paris set statut = 'resolu', confirme_par = auth.uid(), resolu_le = now()
    where id = p_pari and statut = 'a_confirmer' and resolu_par is distinct from auth.uid() and public.dans_pari(groupe_id, entre);
  if not found then raise exception 'confirmation_pari_refusee'; end if;
end;
$$;

create or replace function public.contester_pari(p_pari uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.paris set statut = 'ouvert', gagnante = null, resolu_par = null, resolu_le = null
    where id = p_pari and statut = 'a_confirmer' and resolu_par is distinct from auth.uid() and public.dans_pari(groupe_id, entre);
  if not found then raise exception 'confirmation_pari_refusee'; end if;
end;
$$;

-- ---------- Notifications, rappels et pastilles : les concernés seulement ----------
create or replace function public.push_pari()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform public.notifier(public.comptes_pari(new.groupe_id, new.entre), 'Nouveau pari', new.question, new.cree_par);
  elsif new.statut = 'a_confirmer' and old.statut <> 'a_confirmer' then
    perform public.notifier(public.comptes_pari(new.groupe_id, new.entre), 'Réponse à confirmer', new.question, new.resolu_par);
  end if;
  return null;
end;
$$;

create or replace function public.rappeler_paris()
returns void language plpgsql security definer set search_path = '' as $$
declare x record;
begin
  for x in
    select p.groupe_id, p.entre, p.question, public.rappel_pari((p.cree_le at time zone 'Europe/Paris')::date,
      (p.verdict_le at time zone 'Europe/Paris')::date, (now() at time zone 'Europe/Paris')::date) as rappel
    from public.paris p where p.statut = 'ouvert'
  loop
    if x.rappel is not null then
      perform public.notifier(public.comptes_pari(x.groupe_id, x.entre), x.rappel, x.question);
    end if;
  end loop;
end;
$$;

create or replace function public.mes_actions(p_groupe uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'resultats', (select count(*) from public.resultats r
                  where r.groupe_id = p_groupe and r.statut = 'en_attente' and public.peut_confirmer(r.id)),
    'performances', (select count(*) from public.performances p
                     where p.groupe_id = p_groupe and p.statut = 'en_attente' and public.peut_confirmer_perf(p.id)),
    'defis', (select count(*) from public.defis d
              where d.groupe_id = p_groupe and d.statut = 'propose' and d.limite > now()
                and d.cible_id = public.mon_joueur(p_groupe)),
    'paris', (select count(*) from public.paris x
              where x.groupe_id = p_groupe and public.dans_pari(x.groupe_id, x.entre) and (
                (x.statut = 'a_confirmer' and x.resolu_par is distinct from (select auth.uid()))
                or (x.statut = 'ouvert' and x.ferme_le > now() and not exists (
                      select 1 from public.mises m where m.pari_id = x.id and m.joueur_id = public.mon_joueur(p_groupe))))),
    'objectifs', (select count(*) from public.objectifs o
                  where o.groupe_id = p_groupe and o.accepte_le is null and o.retire_le is null
                    and o.propose_par is distinct from (select auth.uid())))
  where public.est_membre(p_groupe)
$$;

-- ---------- Droits ----------
revoke execute on function public.comptes_pari(uuid, uuid[]) from public, anon, authenticated;
revoke execute on function public.dans_pari(uuid, uuid[]), public.creer_pari(uuid, text, text[], timestamptz, text, uuid[], jsonb, date) from public, anon;
grant execute on function public.dans_pari(uuid, uuid[]), public.creer_pari(uuid, text, text[], timestamptz, text, uuid[], jsonb, date) to authenticated;

insert into public.migrations_appliquees (fichier) values ('26_paris_entre.sql')
  on conflict (fichier) do update set applique_le = now();
notify pgrst, 'reload schema';
