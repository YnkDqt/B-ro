-- 99_tests_rls.sql : vérifie les droits et les règles. Tout se passe dans une transaction annulée à la fin :
-- rien n'est conservé. Joué d'abord sur Postgres local, puis collable dans Supabase > SQL Editor (après 01 à 32).
-- À jouer après 01 à 32. Supabase interdit d'effacer un fichier en SQL : la suppression des preuves
-- (API Storage, propriétaire seulement) se vérifie dans l'app, pas ici.
-- Succès : une ligne « Tests RLS : tout est vert » (le SQL Editor n'affiche que le dernier résultat).
-- Échec : une erreur « ÉCHEC … » qui nomme le test.
-- 4 comptes : P propriétaire, M membre, E étranger, R membre retiré.

begin;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'p@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'm@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000c', 'e@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000d', 'r@test.invalid', 'authenticated', 'authenticated');

do $$ begin
  if (select count(*) from public.profils where id::text like '00000000-0000-0000-0000-00000000000_') <> 4
  then raise exception 'ÉCHEC creation_auto : le déclencheur n''a pas créé les profils'; end if;
  update public.profils set pseudo = 'Pierre' where id = '00000000-0000-0000-0000-00000000000a';
  update public.profils set pseudo = 'Marie' where id = '00000000-0000-0000-0000-00000000000b';
end $$;

-- ===== P : profil seul, puis création du groupe et d'une invitation =====
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare n int; g uuid;
begin
  select count(*) into n from public.profils;
  if n <> 1 then raise exception 'ÉCHEC lecture_soi : P voit % profils au lieu de 1', n; end if;

  update public.profils set pseudo = 'Pirate' where id = '00000000-0000-0000-0000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ÉCHEC maj_autrui : P a modifié le profil de M'; end if;

  begin
    update public.profils set cree_le = now() - interval '1 year' where id = auth.uid();
    raise exception 'ÉCHEC colonne_protegee : P a modifié cree_le';
  exception when insufficient_privilege then null; end;

  begin
    insert into public.profils (id) values ('00000000-0000-0000-0000-0000000000ff');
    raise exception 'ÉCHEC insertion_profil';
  exception when insufficient_privilege then null; end;

  begin
    update public.profils set pseudo = ' x' where id = auth.uid();
    raise exception 'ÉCHEC contrainte_pseudo';
  exception when check_violation then null; end;

  begin
    insert into public.migrations_appliquees (fichier) values ('pirate.sql');
    raise exception 'ÉCHEC registre_ecriture';
  exception when insufficient_privilege then null; end;

  begin
    insert into public.groupes (nom) values ('Direct');
    raise exception 'ÉCHEC groupe_direct : insertion directe acceptée';
  exception when insufficient_privilege then null; end;

  g := public.creer_groupe('Les Mardis');
  perform set_config('test.g', g::text, true);
  perform set_config('test.code', public.creer_invitation(g), true);
  if (select groupe_courant from public.profils where id = auth.uid()) is distinct from g then raise exception 'ÉCHEC groupe_courant_creation'; end if;
  if (select count(*) from public.disciplines where groupe_id = g) <> 3 then raise exception 'ÉCHEC disciplines_depart'; end if;
end $$;

-- ===== M et R rejoignent avec le code =====
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin perform public.rejoindre_groupe(lower(current_setting('test.code'))); end $$;
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true); end $$;
do $$ begin perform public.rejoindre_groupe(current_setting('test.code')); end $$;

-- ===== P retire R, renomme le groupe =====
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid;
begin
  perform public.retirer_membre(g, '00000000-0000-0000-0000-00000000000d');
  if (select count(*) from public.membres where groupe_id = g and statut = 'actif') <> 2 then raise exception 'ÉCHEC retrait'; end if;
  update public.groupes set nom = 'Les Jeudis' where id = g;
  if (select nom from public.groupes where id = g) <> 'Les Jeudis' then raise exception 'ÉCHEC renommer_proprietaire'; end if;
  begin
    perform public.quitter_groupe(g);
    raise exception 'ÉCHEC proprietaire_quitte';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
end $$;

-- Identifiants des joueurs pour la suite (lecture en administrateur).
reset role;
do $$ begin
  perform set_config('test.jp', (select id::text from public.joueurs where user_id = '00000000-0000-0000-0000-00000000000a'), true);
  perform set_config('test.jm', (select id::text from public.joueurs where user_id = '00000000-0000-0000-0000-00000000000b'), true);
  perform set_config('test.jr', (select id::text from public.joueurs where user_id = '00000000-0000-0000-0000-00000000000d'), true);
  perform set_config('test.baby', (select id::text from public.disciplines where groupe_id = current_setting('test.g')::uuid and nom = 'Babyfoot'), true);
end $$;

-- ===== M : membre =====
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid; n int; r uuid;
begin
  if (select count(*) from public.groupes) <> 1 then raise exception 'ÉCHEC membre_lit_groupe'; end if;
  if (select count(*) from public.joueurs where groupe_id = g) <> 3 then raise exception 'ÉCHEC membre_lit_joueurs'; end if;
  if (select count(*) from public.profils) <> 2 then raise exception 'ÉCHEC profils_du_groupe : M doit voir P et lui-même, pas R'; end if;
  update public.groupes set nom = 'Pirates' where id = g;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ÉCHEC renommer_membre'; end if;
  begin
    perform public.retirer_membre(g, '00000000-0000-0000-0000-00000000000a');
    raise exception 'ÉCHEC membre_retire_proprio';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  perform public.creer_invitation(g);

  -- Saisie : M bat P 10 à 7 au babyfoot.
  r := public.saisir_resultat(g, current_setting('test.baby')::uuid, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 1, 'score', 10),
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 2, 'score', 7)));
  perform set_config('test.r1', r::text, true);
  if public.peut_confirmer(r) then raise exception 'ÉCHEC auto_confirmation : M peut confirmer sa saisie'; end if;
  begin
    perform public.confirmer_resultat(r);
    raise exception 'ÉCHEC auto_confirmation_appel';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.saisir_resultat(g, current_setting('test.baby')::uuid, jsonb_build_array(
      jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 1),
      jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 2)));
    raise exception 'ÉCHEC joueur_en_double';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.saisir_resultat(g, current_setting('test.baby')::uuid, jsonb_build_array(
      jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 2),
      jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 2)));
    raise exception 'ÉCHEC sans_vainqueur';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.recalculer_elo(current_setting('test.baby')::uuid);
    raise exception 'ÉCHEC recalcul_public';
  exception when insufficient_privilege then null; end;
end $$;

-- ===== E : étranger =====
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid;
begin
  if (select count(*) from public.groupes) + (select count(*) from public.joueurs) + (select count(*) from public.membres)
     + (select count(*) from public.invitations) + (select count(*) from public.resultats) + (select count(*) from public.camps)
     + (select count(*) from public.disciplines) + (select count(*) from public.change_log) <> 0
  then raise exception 'ÉCHEC etranger_lit : E voit des données du groupe'; end if;
  if (select count(*) from public.profils) <> 1 then raise exception 'ÉCHEC etranger_profils'; end if;
  begin
    perform public.creer_invitation(g);
    raise exception 'ÉCHEC etranger_invite';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    update public.profils set groupe_courant = g where id = auth.uid();
    raise exception 'ÉCHEC etranger_groupe_courant';
  exception when insufficient_privilege then null; end;
  begin
    perform public.saisir_resultat(g, current_setting('test.baby')::uuid, '[]'::jsonb);
    raise exception 'ÉCHEC etranger_saisit';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    insert into public.disciplines (groupe_id, nom) values (g, 'Pirate');
    raise exception 'ÉCHEC etranger_discipline';
  exception when insufficient_privilege then null; end;
  begin
    perform public.confirmer_resultat(current_setting('test.r1')::uuid);
    raise exception 'ÉCHEC etranger_confirme';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
end $$;

-- ===== R : membre retiré =====
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid;
begin
  if (select count(*) from public.groupes) + (select count(*) from public.joueurs) + (select count(*) from public.resultats) <> 0
  then raise exception 'ÉCHEC retire_lit : R voit encore le groupe'; end if;
  if (select groupe_courant from public.profils where id = auth.uid()) is not null then raise exception 'ÉCHEC retire_groupe_courant'; end if;
  begin
    perform public.rejoindre_groupe(current_setting('test.code'));
    raise exception 'ÉCHEC retire_revient';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
end $$;

-- ===== P confirme, l'Elo suit ; puis corrige ; M reconfirme =====
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare r uuid := current_setting('test.r1')::uuid; d uuid := current_setting('test.baby')::uuid;
begin
  perform public.confirmer_resultat(r);
  if (select statut from public.resultats where id = r) <> 'confirme' then raise exception 'ÉCHEC confirmation'; end if;
  if (select valeur from public.elo_joueurs where discipline_id = d and joueur_id = current_setting('test.jm')::uuid) <> 1016
  then raise exception 'ÉCHEC elo_gagnant : % au lieu de 1016',
    (select valeur from public.elo_joueurs where discipline_id = d and joueur_id = current_setting('test.jm')::uuid); end if;
  if (select valeur from public.elo_joueurs where discipline_id = d and joueur_id = current_setting('test.jp')::uuid) <> 984
  then raise exception 'ÉCHEC elo_perdant'; end if;
  if (select count(*) from public.change_log where resultat_id = r) <> 2 then raise exception 'ÉCHEC journal_confirmation'; end if;

  -- P corrige : c'est lui qui a gagné. Retour en attente, Elo retiré.
  perform public.corriger_resultat(r, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 2, 'score', 8),
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 1, 'score', 10)));
  if (select statut from public.resultats where id = r) <> 'en_attente' then raise exception 'ÉCHEC correction_statut'; end if;
  if (select count(*) from public.elo_joueurs where discipline_id = d) <> 0 then raise exception 'ÉCHEC correction_elo_retire'; end if;
  if (select avant -> 'camps' -> 0 ->> 'rang' from public.change_log where resultat_id = r and action = 'correction') <> '1'
  then raise exception 'ÉCHEC journal_avant'; end if;
  if public.peut_confirmer(r) then raise exception 'ÉCHEC correcteur_confirme'; end if;
end $$;

reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare r uuid := current_setting('test.r1')::uuid; d uuid := current_setting('test.baby')::uuid; r2 uuid;
begin
  perform public.confirmer_resultat(r);
  if (select valeur from public.elo_joueurs where discipline_id = d and joueur_id = current_setting('test.jp')::uuid) <> 1016
  then raise exception 'ÉCHEC elo_apres_correction'; end if;
  if (select total from public.v_saison where joueur_id = current_setting('test.jp')::uuid) <> 16 then raise exception 'ÉCHEC saison_total'; end if;
  if (select classe from public.v_saison where joueur_id = current_setting('test.jp')::uuid) then raise exception 'ÉCHEC saison_seuil'; end if;
  if (select count(*) from public.v_classements where discipline_id = d) <> 2 then raise exception 'ÉCHEC vue_classements'; end if;

  -- Contestation puis annulation.
  r2 := public.saisir_resultat(current_setting('test.g')::uuid, d, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 1, 'score', 10),
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 2, 'score', 2)));
  perform set_config('test.r2', r2::text, true);
end $$;

reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare r2 uuid := current_setting('test.r2')::uuid;
begin
  perform public.contester_resultat(r2, 'Pas joué ce soir');
  if (select statut from public.resultats where id = r2 and conteste_par = auth.uid()) is distinct from 'conteste' then raise exception 'ÉCHEC contestation'; end if;
  begin
    perform public.annuler_resultat(r2);
    raise exception 'ÉCHEC annulation_par_autrui';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
end $$;

-- ===== Correction avec changement de discipline : babyfoot -> ping-pong, puis retour =====
do $$
declare r uuid := current_setting('test.r1')::uuid; d uuid := current_setting('test.baby')::uuid; pp uuid;
begin
  select id into pp from public.disciplines where groupe_id = current_setting('test.g')::uuid and nom = 'Ping-pong';
  perform set_config('test.pp', pp::text, true);
  perform public.corriger_resultat(r, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 2, 'score', 8),
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 1, 'score', 10)), pp);
  if (select discipline_id from public.resultats where id = r) <> pp then raise exception 'ÉCHEC correction_discipline'; end if;
  if exists (select 1 from public.elo_joueurs where discipline_id = d) then raise exception 'ÉCHEC correction_discipline_elo_ancien'; end if;
end $$;

reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare r uuid := current_setting('test.r1')::uuid; d uuid := current_setting('test.baby')::uuid; pp uuid := current_setting('test.pp')::uuid;
begin
  perform public.confirmer_resultat(r);
  if (select count(*) from public.elo_joueurs where discipline_id = pp) <> 2 then raise exception 'ÉCHEC correction_discipline_elo_nouveau'; end if;
  perform public.corriger_resultat(r, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 2, 'score', 8),
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 1, 'score', 10)), d);
end $$;

reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare r uuid := current_setting('test.r1')::uuid; d uuid := current_setting('test.baby')::uuid; pp uuid := current_setting('test.pp')::uuid;
begin
  perform public.confirmer_resultat(r);
  if exists (select 1 from public.elo_joueurs where discipline_id = pp) then raise exception 'ÉCHEC correction_retour_elo_ancien'; end if;
  if (select valeur from public.elo_joueurs where discipline_id = d and joueur_id = current_setting('test.jp')::uuid) <> 1016
  then raise exception 'ÉCHEC correction_retour_elo'; end if;
end $$;

reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare r2 uuid := current_setting('test.r2')::uuid;
begin
  perform public.annuler_resultat(r2);
  if (select statut from public.resultats where id = r2) <> 'annule' then raise exception 'ÉCHEC annulation'; end if;
end $$;

-- ===== S6 : performances, preuves, records =====
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid; d uuid; p1 uuid;
begin
  insert into public.disciplines (groupe_id, nom, mode, unite) values (g, '5 km', 'performance', 'temps') returning id into d;
  perform set_config('test.d5', d::text, true);
  insert into storage.objects (bucket_id, name, owner, owner_id) values ('preuves', g || '/m1.jpg', auth.uid(), auth.uid()::text);
  begin
    perform public.saisir_resultat(g, d, jsonb_build_array(
      jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 1),
      jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 2)));
    raise exception 'ÉCHEC match_sur_performance';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  p1 := public.saisir_performance(g, d, current_setting('test.jm')::uuid, 1308, null, g || '/m1.jpg');
  perform set_config('test.p1', p1::text, true);
  if public.peut_confirmer_perf(p1) then raise exception 'ÉCHEC perf_auto_confirmation'; end if;
end $$;

reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid;
begin
  if (select count(*) from public.performances) + (select count(*) from storage.objects) <> 0 then raise exception 'ÉCHEC etranger_preuves'; end if;
  begin
    insert into storage.objects (bucket_id, name, owner, owner_id) values ('preuves', g || '/e.jpg', auth.uid(), auth.uid()::text);
    raise exception 'ÉCHEC etranger_envoie_preuve';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects (bucket_id, name, owner, owner_id) values ('preuves', 'pas-un-uuid/e.jpg', auth.uid(), auth.uid()::text);
    raise exception 'ÉCHEC dossier_invalide';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid; d uuid := current_setting('test.d5')::uuid; p2 uuid; s uuid;
begin
  if (select count(*) from storage.objects) <> 1 then raise exception 'ÉCHEC membre_voit_preuve'; end if;
  perform public.confirmer_performance(current_setting('test.p1')::uuid);
  if (select count(*) from public.v_records_historique where discipline_id = d and en_cours) <> 1 then raise exception 'ÉCHEC record_cree'; end if;
  -- Meilleure mais sans preuve : pas un record.
  p2 := public.saisir_performance(g, d, current_setting('test.jp')::uuid, 1290);
  perform set_config('test.p2', p2::text, true);
  begin
    perform public.ajouter_preuve(p2, g || '/m1.jpg');
    raise exception 'ÉCHEC preuve_d_autrui';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.retirer_preuve(current_setting('test.p1')::uuid);
    raise exception 'ÉCHEC retirer_preuve_d_autrui';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;

  -- Soirée : un résultat saisi pendant la soirée lui est rattaché.
  s := public.ouvrir_soiree(g, '');
  if public.ouvrir_soiree(g, 'Autre') <> s then raise exception 'ÉCHEC une_seule_soiree'; end if;
  perform set_config('test.s', s::text, true);
  perform set_config('test.r3', public.saisir_resultat(g, current_setting('test.baby')::uuid, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 1, 'score', 10),
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 2, 'score', 4)))::text, true);
  if (select soiree_id from public.resultats where id = current_setting('test.r3')::uuid) is distinct from s then raise exception 'ÉCHEC rattachement_soiree'; end if;
  -- Match nul pendant la soirée : ce n'est une victoire pour personne.
  perform set_config('test.r4', public.saisir_resultat(g, current_setting('test.baby')::uuid, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 1, 'score', 10),
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 1, 'score', 10)))::text, true);
end $$;

reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid; d uuid := current_setting('test.d5')::uuid;
begin
  perform public.confirmer_performance(current_setting('test.p2')::uuid);
  if (select joueur_id from public.v_records_historique where discipline_id = d and en_cours) <> current_setting('test.jm')::uuid
  then raise exception 'ÉCHEC record_sans_preuve'; end if;
  perform public.confirmer_resultat(current_setting('test.r3')::uuid);
  perform public.confirmer_resultat(current_setting('test.r4')::uuid);
  if (select victoires from public.v_bilan_soiree where soiree_id = current_setting('test.s')::uuid and joueur_id = current_setting('test.jm')::uuid) <> 0
  then raise exception 'ÉCHEC bilan_nul_pas_victoire'; end if;
  if (select victoires from public.v_bilan_soiree where soiree_id = current_setting('test.s')::uuid and joueur_id = current_setting('test.jp')::uuid) <> 1
  then raise exception 'ÉCHEC bilan_soiree'; end if;
  perform public.fermer_soiree(current_setting('test.s')::uuid);
  -- M retire sa preuve (dans l'app, le fichier est d'abord effacé par l'API Storage) : le record disparaît.
  perform public.retirer_preuve(current_setting('test.p1')::uuid);
  if exists (select 1 from public.v_records_historique where discipline_id = d) then raise exception 'ÉCHEC record_sans_preuve_apres_retrait'; end if;
end $$;

-- ===== S8 : paris, défis, gages =====
-- Tout se passe dans la même transaction (même heure) : les matchs déjà joués sont reculés d'une heure.
reset role;
update public.resultats set joue_le = now() - interval '1 hour' where groupe_id = current_setting('test.g')::uuid;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid; pa uuid; n int;
begin
  pa := public.creer_pari(g, 'Qui gagne mardi ?', array['Pierre', 'Marie', ' pierre ', ''], now() + interval '1 day', 'Les croissants');
  perform set_config('test.pa', pa::text, true);
  if (select array_length(options, 1) from public.paris where id = pa) <> 2 then raise exception 'ÉCHEC options_nettoyees'; end if;
  begin
    perform public.creer_pari(g, 'Seul ?', array['Oui'], now() + interval '1 day');
    raise exception 'ÉCHEC options_minimum';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.creer_pari(g, 'Passé ?', array['Oui', 'Non'], now() - interval '1 hour');
    raise exception 'ÉCHEC cloture_passee';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    insert into public.paris (groupe_id, question, options, ferme_le) values (g, 'Direct', array['a', 'b'], now() + interval '1 day');
    raise exception 'ÉCHEC pari_direct';
  exception when insufficient_privilege then null; end;
  perform public.miser(pa, 1);
  begin
    perform public.miser(pa, 3);
    raise exception 'ÉCHEC choix_hors_liste';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;

  -- Défi performance sans valeur : le meilleur temps confirmé de P (1290) est à battre.
  perform set_config('test.df1', public.lancer_defi(g, current_setting('test.d5')::uuid, current_setting('test.jm')::uuid,
    now() + interval '7 days')::text, true);
  if (select valeur from public.defis where id = current_setting('test.df1')::uuid) <> 1290 then raise exception 'ÉCHEC valeur_par_defaut'; end if;
  perform set_config('test.df2', public.lancer_defi(g, current_setting('test.baby')::uuid, current_setting('test.jm')::uuid,
    now() + interval '7 days', null, 'Revanche', 'La vaisselle')::text, true);
  begin
    perform public.lancer_defi(g, current_setting('test.baby')::uuid, current_setting('test.jr')::uuid, now() + interval '7 days');
    raise exception 'ÉCHEC defi_membre_retire';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.lancer_defi(g, current_setting('test.baby')::uuid, current_setting('test.jp')::uuid, now() + interval '7 days');
    raise exception 'ÉCHEC defi_soi_meme';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.repondre_defi(current_setting('test.df2')::uuid, true);
    raise exception 'ÉCHEC auteur_accepte';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  if public.etat_defi(current_setting('test.df2')::uuid) <> 'propose' then raise exception 'ÉCHEC etat_propose'; end if;
end $$;

-- E (étranger) et R (retiré) ne voient ni ne touchent rien.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$ begin
  if (select count(*) from public.paris) + (select count(*) from public.mises) + (select count(*) from public.v_defis)
     + (select count(*) from public.v_gages) <> 0 then raise exception 'ÉCHEC etranger_paris'; end if;
  begin
    perform public.miser(current_setting('test.pa')::uuid, 1);
    raise exception 'ÉCHEC etranger_mise';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.resoudre_pari(current_setting('test.pa')::uuid, 1);
    raise exception 'ÉCHEC etranger_resout';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
end $$;
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true); end $$;
do $$ begin
  if (select count(*) from public.paris) + (select count(*) from public.defis) <> 0 then raise exception 'ÉCHEC retire_paris'; end if;
  begin
    perform public.miser(current_setting('test.pa')::uuid, 2);
    raise exception 'ÉCHEC retire_mise';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
end $$;

-- M mise, propose la réponse, accepte les défis, bat le temps et gagne au babyfoot.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid; pa uuid := current_setting('test.pa')::uuid;
begin
  perform public.miser(pa, 1);
  perform public.miser(pa, 2);
  if (select count(*) from public.mises where pari_id = pa) <> 2 then raise exception 'ÉCHEC mise_unique'; end if;
  perform public.resoudre_pari(pa, 1);
  begin
    perform public.confirmer_pari(pa);
    raise exception 'ÉCHEC pari_auto_confirme';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.miser(pa, 1);
    raise exception 'ÉCHEC mise_apres_reponse';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.annuler_pari(pa);
    raise exception 'ÉCHEC annuler_pari_d_autrui';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;

  perform public.repondre_defi(current_setting('test.df1')::uuid, true);
  perform public.repondre_defi(current_setting('test.df2')::uuid, true);
  perform set_config('test.p3', public.saisir_performance(g, current_setting('test.d5')::uuid, current_setting('test.jm')::uuid, 1250)::text, true);
  if public.etat_defi(current_setting('test.df1')::uuid) <> 'en_cours' then raise exception 'ÉCHEC defi_en_attente_de_confirmation'; end if;
  perform set_config('test.r4', public.saisir_resultat(g, current_setting('test.baby')::uuid, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 1, 'score', 10),
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 2, 'score', 7)))::text, true);
end $$;

-- P confirme : pari résolu, défis réussis par M, gages dus.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare pa uuid := current_setting('test.pa')::uuid; df2 uuid := current_setting('test.df2')::uuid;
begin
  perform public.confirmer_pari(pa);
  perform public.confirmer_performance(current_setting('test.p3')::uuid);
  perform public.confirmer_resultat(current_setting('test.r4')::uuid);
  if public.etat_defi(current_setting('test.df1')::uuid) <> 'reussi' then raise exception 'ÉCHEC defi_perf_reussi'; end if;
  if (select etat || debiteur_id from public.v_defis where id = df2) <> 'reussi' || current_setting('test.jp') then raise exception 'ÉCHEC defi_match_reussi'; end if;
  if (select count(*) from public.v_gages where not honore) <> 2 then raise exception 'ÉCHEC gages_dus'; end if;
  begin
    perform public.honorer_gage('defi', df2, current_setting('test.jp')::uuid);
    raise exception 'ÉCHEC gage_auto_honore';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  begin
    perform public.annuler_defi(df2);
    raise exception 'ÉCHEC annuler_defi_termine';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  perform public.honorer_gage('pari', pa, current_setting('test.jm')::uuid);
end $$;

reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.honorer_gage('defi', current_setting('test.df2')::uuid, current_setting('test.jp')::uuid);
  if exists (select 1 from public.v_gages where not honore) then raise exception 'ÉCHEC gages_honores'; end if;
end $$;

-- ===== S9 : actions en attente, export =====
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","email":"p@test.invalid"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid; x jsonb;
begin
  perform public.creer_pari(g, 'Encore une ?', array['Oui', 'Non'], now() + interval '1 day');
  x := public.exporter_mes_donnees();
  if x -> 'compte' ->> 'email' <> 'p@test.invalid' or jsonb_array_length(x -> 'groupes') <> 1
     or jsonb_array_length(x -> 'groupes' -> 0 -> 'paris') <> 2 then raise exception 'ÉCHEC export'; end if;
end $$;
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin
  if (public.mes_actions(current_setting('test.g')::uuid) ->> 'paris')::int <> 1 then raise exception 'ÉCHEC actions_pari'; end if;
end $$;
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$ begin
  if public.mes_actions(current_setting('test.g')::uuid) is not null then raise exception 'ÉCHEC actions_etranger'; end if;
  if jsonb_array_length(public.exporter_mes_donnees() -> 'groupes') <> 0 then raise exception 'ÉCHEC export_etranger'; end if;
end $$;

-- ===== S9 : push (abonnements, file d'envoi) =====
reset role;
update public.push_reglages set fonction_url = 'https://exemple.invalid/functions/v1/notifier' where id = 1;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.enregistrer_abonnement('https://push.exemple.invalid/m', 'cle', 'auth');
  if (select count(*) from public.abonnements_push) <> 1 then raise exception 'ÉCHEC abonnement_soi'; end if;
  if not public.tester_push() then raise exception 'ÉCHEC tester_push'; end if;
  begin
    perform 1 from public.notifications;
    raise exception 'ÉCHEC file_lisible';
  exception when insufficient_privilege then null; end;
  begin
    perform public.notifier(array[auth.uid()], 'x', 'y');
    raise exception 'ÉCHEC notifier_appelable';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.push_reglages;
    raise exception 'ÉCHEC reglages_lisibles';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.g')::uuid;
begin
  if (select count(*) from public.abonnements_push) <> 0 then raise exception 'ÉCHEC abonnement_d_autrui_visible'; end if;
  perform public.retirer_abonnement('https://push.exemple.invalid/m');
  perform public.creer_pari(g, 'Pizza ou burger ?', array['Pizza', 'Burger'], now() + interval '1 day');
  perform public.lancer_defi(g, current_setting('test.baby')::uuid, current_setting('test.jm')::uuid, now() + interval '3 days');
  perform public.saisir_resultat(g, current_setting('test.baby')::uuid, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 1),
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 2)));
  set constraints all immediate;
end $$;
reset role;
do $$
declare m uuid := '00000000-0000-0000-0000-00000000000b'; n int;
begin
  if not exists (select 1 from public.abonnements_push where user_id = m) then raise exception 'ÉCHEC retirer_abonnement_d_autrui'; end if;
  if (select string_agg(titre, ',' order by id) from public.notifications where user_id = m)
     <> 'B/ro,Nouveau pari,Nouveau défi,À confirmer' then raise exception 'ÉCHEC notifications_m : %',
       (select string_agg(titre, ',' order by id) from public.notifications where user_id = m); end if;
  if exists (select 1 from public.notifications where user_id <> m) then raise exception 'ÉCHEC notification_sans_abonnement'; end if;
  -- Appels à la fonction : vérifiés seulement en local (net.appels imite pg_net ; Supabase les met dans sa propre file).
  if to_regclass('net.appels') is not null then
    execute 'select count(*) from net.appels' into n;
    if n < 4 then raise exception 'ÉCHEC appel_fonction'; end if;
  end if;
  perform public.relancer_confirmations();
end $$;
-- La fonction « notifier » (rôle service_role) doit pouvoir lire les réglages et vider la file.
do $$ begin
  if not (has_table_privilege('service_role', 'public.push_reglages', 'SELECT, UPDATE')
          and has_table_privilege('service_role', 'public.notifications', 'SELECT, UPDATE, DELETE')
          and has_table_privilege('service_role', 'public.abonnements_push', 'SELECT, DELETE'))
  then raise exception 'ÉCHEC droits_fonction_notifier'; end if;
end $$;

-- ===== Potes sans compte, couleurs, records libres, objectifs (12 et 13) =====
-- M crée « La bande », seul inscrit : tout ce qu'il note compte tout de suite.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare
  g uuid; m uuid; l uuid; k uuid; bf uuid; dix uuid; gain uuid; trail uuid; r uuid; x uuid; o uuid;
begin
  g := public.creer_groupe('La bande');
  if public.ajouter_potes(g, array['Léo', '  léo ', 'Karim', '', repeat('x', 25)]) <> 2 then raise exception 'ÉCHEC potes_ajout'; end if;
  if public.ajouter_potes(g, array['KARIM']) <> 0 then raise exception 'ÉCHEC potes_doublon'; end if;
  if (select count(distinct couleur) from public.v_joueurs where groupe_id = g and actif) <> 3 then raise exception 'ÉCHEC couleurs_depart'; end if;
  select id into m from public.joueurs where groupe_id = g and user_id = auth.uid();
  select id into l from public.joueurs where groupe_id = g and nom = 'Léo';
  select id into k from public.joueurs where groupe_id = g and nom = 'Karim';
  select id into bf from public.disciplines where groupe_id = g and nom = 'Babyfoot';

  r := public.saisir_resultat(g, bf, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(l), 'rang', 2)));
  if not (select statut = 'confirme' and auto from public.resultats where id = r) then raise exception 'ÉCHEC compte_tout_de_suite'; end if;
  if (select valeur from public.elo_joueurs where discipline_id = bf and joueur_id = l) <> 984 then raise exception 'ÉCHEC compte_elo'; end if;
  perform public.corriger_resultat(r, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 2), jsonb_build_object('joueurs', jsonb_build_array(l), 'rang', 1)));
  if (select valeur from public.elo_joueurs where discipline_id = bf and joueur_id = l) <> 1016 then raise exception 'ÉCHEC correction_auto'; end if;
  x := public.saisir_resultat(g, bf, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(k), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(l), 'rang', 2)));
  perform public.annuler_resultat(x);
  if exists (select 1 from public.elo_variations where resultat_id = x) then raise exception 'ÉCHEC annuler_auto'; end if;

  if (select (gagnes, perdus, nb)::text from public.v_duels where joueur_id = l and adversaire_id = m) <> '(1,0,1)' then raise exception 'ÉCHEC duels'; end if;

  perform public.changer_couleur(m, 'corail');
  perform public.changer_couleur(k, 'corail');
  perform public.renommer_pote(k, 'Karim B.');
  begin perform public.changer_couleur(k, 'fluo'); raise exception 'ÉCHEC couleur_inconnue'; exception when check_violation then null; end;

  insert into public.disciplines (groupe_id, nom, mode, unite, categorie) values (g, '10 km', 'performance', 'temps', 'Course à pied') returning id into dix;
  insert into public.disciplines (groupe_id, nom, mode, unite, sens) values (g, 'Gainage', 'performance', 'temps', 'max') returning id into gain;
  if (select sens from public.disciplines where id = dix) <> 'min' then raise exception 'ÉCHEC sens_depart'; end if;
  insert into storage.objects (bucket_id, name, owner, owner_id) values
    ('preuves', g || '/a.jpg', auth.uid(), auth.uid()::text), ('preuves', g || '/b.jpg', auth.uid(), auth.uid()::text), ('preuves', g || '/c.jpg', auth.uid(), auth.uid()::text);
  perform public.saisir_performance(g, gain, m, 60, null, g || '/a.jpg');
  perform public.saisir_performance(g, gain, l, 90, null, g || '/b.jpg');
  if (select valeur from public.v_records_historique where discipline_id = gain and en_cours) <> 90 then raise exception 'ÉCHEC record_le_plus_long'; end if;

  -- Trail : la base calcule le km-effort (la valeur envoyée est ignorée), et refuse une distance sur un autre record.
  insert into public.disciplines (groupe_id, nom, mode, unite, sens, suffixe) values (g, 'Trail le plus dur', 'performance', 'points', 'max', 'km-effort') returning id into trail;
  o := public.saisir_performance(g, trail, m, 999, null, null, 41, 1915);
  if (select (valeur, distance_km, denivele_m)::text from public.performances where id = o) <> '(60.150,41.000,1915)' then raise exception 'ÉCHEC trail_km_effort'; end if;
  begin perform public.saisir_performance(g, gain, m, 60, null, null, 41, 1915); raise exception 'ÉCHEC trail_autre_record'; exception when raise_exception then
    if sqlerrm <> 'valeur_invalide' then raise; end if; end;
  begin perform public.saisir_performance(g, trail, m, 60, null, null, 41, null); raise exception 'ÉCHEC trail_incomplet'; exception when raise_exception then
    if sqlerrm <> 'valeur_invalide' then raise; end if; end;
  begin perform public.saisir_performance(g, gain, m, 60, null, null, null, null, 3600); raise exception 'ÉCHEC trail_temps_seul'; exception when raise_exception then
    if sqlerrm <> 'valeur_invalide' then raise; end if; end;
  -- À effort égal, le temps départage : sans temps, 6 h, puis 7 h (ne prend rien), 5 h ; un plus gros effort passe devant même plus lent.
  for i in 1..5 loop
    perform public.saisir_performance(g, trail, case when i % 2 = 0 then l else m end, 0, null, null, case when i = 5 then 42 else 41 end, 1915, (array[21600, 25200, 18000, 18000, 36000])[i]);
  end loop;
  reset role;
  update public.performances p set statut = 'confirme', preuve_chemin = g || '/t' || p.id || '.jpg', saisi_le = now() - (case when p.duree_s is null then 9 when p.duree_s = 21600 then 8 when p.duree_s = 25200 then 7 when p.distance_km = 42 then 5 else 6 end) * interval '1 hour'
    where p.discipline_id = trail;
  set local role authenticated;
  if (select string_agg(coalesce(duree_s::text, '-') || case when en_cours then '*' else '' end, ' ' order by saisi_le) from public.v_records_historique where discipline_id = trail)
    <> '- 21600 18000 36000*' then raise exception 'ÉCHEC trail_temps'; end if;

  -- Objectifs : deux paliers, le meilleur seul compte, une fois ; sans preuve, rien.
  perform public.proposer_objectif(g, dix, 3300, 10);
  o := public.proposer_objectif(g, dix, 3000, 30);
  if (select accepte_le from public.objectifs where id = o) is null then raise exception 'ÉCHEC objectif_seul'; end if;
  perform public.saisir_performance(g, dix, l, 2900);
  if exists (select 1 from public.v_objectifs_atteints where groupe_id = g) then raise exception 'ÉCHEC objectif_sans_preuve'; end if;
  perform public.saisir_performance(g, dix, l, 2950, null, g || '/c.jpg');
  if (select sum(points) from public.v_objectifs_atteints where groupe_id = g) <> 30 then raise exception 'ÉCHEC objectif_palier'; end if;
  if (select (matchs, bonus, total)::text from public.v_saison where joueur_id = l) not like '(16%,30%,46%)' then raise exception 'ÉCHEC objectif_saison'; end if;
  begin perform public.proposer_objectif(g, dix, 3000, 101); raise exception 'ÉCHEC objectif_points'; exception when raise_exception then
    if sqlerrm <> 'points_invalides' then raise; end if; end;

  x := public.lancer_defi(g, bf, k, now() + interval '1 day');
  if (select etat from public.v_defis where id = x) <> 'en_cours' then raise exception 'ÉCHEC defi_sans_compte'; end if;
  x := public.creer_pari(g, 'Il pleut demain ?', array['Oui', 'Non'], now() + interval '1 day');
  perform public.resoudre_pari(x, 1);
  if (select statut from public.paris where id = x) <> 'resolu' then raise exception 'ÉCHEC pari_seul'; end if;

  perform public.retirer_pote(k);
  if (select actif from public.v_joueurs where id = k) then raise exception 'ÉCHEC retirer_pote'; end if;
  perform set_config('test.g2', g::text, true); perform set_config('test.m2', m::text, true); perform set_config('test.l2', l::text, true);
  perform set_config('test.bf2', bf::text, true); perform set_config('test.dix', dix::text, true);
  perform set_config('test.code2', public.creer_invitation(g, l), true);
end $$;

-- E, étranger : rien de tout ça ne lui est permis.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$
declare
  g uuid := current_setting('test.g2')::uuid;
  l uuid := current_setting('test.l2')::uuid;
  v text;
begin
  if exists (select 1 from public.objectifs) or exists (select 1 from public.v_objectifs_atteints) or exists (select 1 from public.v_saisons) or exists (select 1 from public.v_duels) then
    raise exception 'ÉCHEC etranger_objectifs';
  end if;
  foreach v in array array[
    format('select public.ajouter_potes(%L, array[''Pirate''])', g), format('select public.renommer_pote(%L, ''Pirate'')', l),
    format('select public.retirer_pote(%L)', l), format('select public.changer_couleur(%L, ''bleu'')', l),
    format('select public.creer_invitation(%L, %L)', g, l), format('select public.reprendre_pote(%L)', l),
    format('select public.proposer_objectif(%L, %L, 10, 10)', g, current_setting('test.dix'))] loop
    begin
      execute v;
      raise exception 'ÉCHEC etranger_permis : %', v;
    exception when raise_exception then
      if sqlerrm like 'ÉCHEC%' then raise; end if;
    end;
  end loop;
  begin
    insert into public.objectifs (groupe_id, discipline_id, seuil, points) values (g, current_setting('test.dix')::uuid, 1, 1);
    raise exception 'ÉCHEC objectif_direct';
  exception when insufficient_privilege then null; end;
end $$;

-- R s'inscrit avec le lien au nom de Léo : il reprend son joueur et son historique.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true); end $$;
do $$
declare
  g uuid := current_setting('test.g2')::uuid;
  l uuid := current_setting('test.l2')::uuid;
  r uuid;
begin
  perform public.rejoindre_groupe(current_setting('test.code2'));
  if (select user_id from public.joueurs where id = l) is distinct from auth.uid() then raise exception 'ÉCHEC reprise_joueur'; end if;
  if (select count(*) from public.v_joueurs where groupe_id = g and actif) <> 2 then raise exception 'ÉCHEC reprise_doublon'; end if;
  if (select total from public.v_saison where joueur_id = l) <> 46 then raise exception 'ÉCHEC reprise_historique'; end if;
  begin perform public.changer_couleur(current_setting('test.m2')::uuid, 'bleu'); raise exception 'ÉCHEC couleur_autrui';
  exception when raise_exception then if sqlerrm <> 'couleur_refusee' then raise; end if; end;
  -- Deux inscrits face à face : il faut de nouveau confirmer.
  r := public.saisir_resultat(g, current_setting('test.bf2')::uuid, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(l), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.m2')), 'rang', 2)));
  if (select statut from public.resultats where id = r) <> 'en_attente' then raise exception 'ÉCHEC confirmation_inscrits'; end if;
  r := public.proposer_objectif(g, current_setting('test.dix')::uuid, 2700, 60);
  begin perform public.accepter_objectif(r); raise exception 'ÉCHEC objectif_auto_accepte';
  exception when raise_exception then if sqlerrm <> 'objectif_refuse' then raise; end if; end;
  perform set_config('test.obj', r::text, true);
end $$;
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin
  if (public.mes_actions(current_setting('test.g2')::uuid) ->> 'objectifs')::int <> 1 then raise exception 'ÉCHEC pastille_objectif'; end if;
  perform public.accepter_objectif(current_setting('test.obj')::uuid);
  perform public.retirer_objectif(current_setting('test.obj')::uuid);
  perform public.ajouter_potes(current_setting('test.g2')::uuid, array['Zoé']);
  perform set_config('test.code2', public.creer_invitation(current_setting('test.g2')::uuid), true);
end $$;

-- E rejoint par le lien général et se reconnaît dans « Zoé » ; ensuite il repart.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$
declare
  g uuid := current_setting('test.g2')::uuid;
  z uuid;
begin
  perform public.rejoindre_groupe(current_setting('test.code2'));
  select id into z from public.joueurs where groupe_id = g and nom = 'Zoé';
  perform public.reprendre_pote(z);
  if (select count(*) from public.joueurs where groupe_id = g and user_id = auth.uid() and id = z) <> 1
     or (select count(*) from public.v_joueurs where groupe_id = g and actif) <> 3 then raise exception 'ÉCHEC reprendre_pote'; end if;
  perform public.quitter_groupe(g);
end $$;

-- ===== 19 : prendre un profil sans se tromper =====
-- M crée un groupe avec deux potes ; E prend le mauvais, ne peut pas en prendre un deuxième, M répare.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid; k uuid; t uuid; d uuid; moi uuid;
begin
  g := public.creer_groupe('Profils');
  perform public.ajouter_potes(g, array['Karim', 'Tom']);
  select id into k from public.joueurs where groupe_id = g and nom = 'Karim';
  select id into t from public.joueurs where groupe_id = g and nom = 'Tom';
  select id into moi from public.joueurs where groupe_id = g and user_id = auth.uid();
  insert into public.disciplines (groupe_id, nom) values (g, 'Palet') returning id into d;
  perform public.saisir_resultat(g, d, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(k), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(moi), 'rang', 2)));
  insert into public.disciplines (groupe_id, nom, mode, unite, sens) values (g, '10 km', 'performance', 'temps', 'min') returning id into d;
  perform public.saisir_performance(g, d, k, 3000);
  if (select (parties, records, nom) from public.apercu_pote(k)) is distinct from (1, 1, 'Karim'::text) then raise exception 'ÉCHEC apercu_pote'; end if;
  perform set_config('test.gs', g::text, true); perform set_config('test.ks', k::text, true); perform set_config('test.ts', t::text, true);
  perform set_config('test.cs', public.creer_invitation(g), true);
  perform set_config('test.cst', public.creer_invitation(g, t), true);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.gs')::uuid; k uuid := current_setting('test.ks')::uuid; t uuid := current_setting('test.ts')::uuid; x record;
begin
  if exists (select 1 from public.apercu_pote(k)) then raise exception 'ÉCHEC apercu_etranger'; end if;
  select * into x from public.apercu_invitation(current_setting('test.cs'));
  if x.groupe <> 'Profils' or x.membre or x.pote is not null then raise exception 'ÉCHEC apercu_lien_general'; end if;
  select * into x from public.apercu_invitation(current_setting('test.cst'));
  if x.pote <> 'Tom' or x.parties <> 0 then raise exception 'ÉCHEC apercu_lien_nomme'; end if;
  begin perform public.traces_joueur(k); raise exception 'ÉCHEC traces_appelable';
  exception when insufficient_privilege then null; end;
  -- Le lien porte le nom de Tom, mais ce n'est pas lui.
  perform public.rejoindre_groupe(current_setting('test.cst'), true);
  if (select user_id from public.joueurs where id = t) is not null or not exists (select 1 from public.joueurs where groupe_id = g and user_id = auth.uid()) then raise exception 'ÉCHEC rejoindre_sans_profil'; end if;
  -- Il se trompe : Tom n'a rien joué, l'ancienne règle laissait ensuite prendre Karim aussi.
  perform public.reprendre_pote(t);
  begin perform public.reprendre_pote(k); raise exception 'ÉCHEC deuxieme_profil';
  exception when raise_exception then if sqlerrm <> 'deja_repris' then raise; end if; end;
  begin perform public.detacher_membre(t, 'Tom'); raise exception 'ÉCHEC detacher_par_membre';
  exception when raise_exception then if sqlerrm <> 'pas_proprietaire' then raise; end if; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.gs')::uuid; t uuid := current_setting('test.ts')::uuid; v_err text; v_nom text;
begin
  if (select nom_avant from public.v_joueurs where id = t) <> 'Tom' then raise exception 'ÉCHEC nom_avant'; end if;
  foreach v_nom in array array['', 'karim'] loop
    begin perform public.detacher_membre(t, v_nom); raise exception 'ÉCHEC detacher_nom';
    exception when raise_exception then if sqlerrm not in ('nom_invalide', 'nom_pris') then raise; end if; end;
  end loop;
  begin perform public.detacher_membre((select id from public.joueurs where groupe_id = g and user_id = auth.uid()), 'Moi'); raise exception 'ÉCHEC detacher_soi';
  exception when raise_exception then if sqlerrm <> 'detacher_refuse' then raise; end if; end;
  perform public.detacher_membre(t, ' Tom ');
  if (select (nom, invite, actif, user_id, nom_avant) from public.v_joueurs where id = t) is distinct from ('Tom'::text, true, true, null::uuid, null::text) then raise exception 'ÉCHEC detacher'; end if;
  if (select count(*) from public.v_joueurs where groupe_id = g and actif) <> 4 then raise exception 'ÉCHEC detacher_profil_neuf'; end if;
end $$;
-- Séparé, il reste dans le groupe et peut prendre le bon profil, avec son historique.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$ declare k uuid := current_setting('test.ks')::uuid; begin
  perform public.reprendre_pote(k);
  if (select user_id from public.joueurs where id = k) is distinct from auth.uid() or (select count(*) from public.performances where joueur_id = k) <> 1 then raise exception 'ÉCHEC bon_profil'; end if;
end $$;
reset role;
delete from public.groupes where id = current_setting('test.gs')::uuid;

-- ===== Parties comptées en direct, règles maison (14) =====
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare g uuid; moi uuid; leo uuid; pa uuid; r uuid; d uuid;
begin
  g := public.creer_groupe('Parties');
  perform set_config('test.gp', g::text, true);
  perform public.ajouter_potes(g, array['Léo']);
  select id into moi from public.joueurs where groupe_id = g and user_id = auth.uid();
  select id into leo from public.joueurs where groupe_id = g and nom = 'Léo';
  select id into d from public.disciplines where groupe_id = g and nom = 'Fléchettes';
  pa := public.ouvrir_partie(g, '{"jeu":"flechettes","coups":[]}');
  perform set_config('test.partie', pa::text, true);
  if public.enregistrer_partie(pa, 1, '{"jeu":"flechettes","coups":[{"p":60}]}') <> 2 then raise exception 'ÉCHEC partie_version'; end if;
  begin
    perform public.enregistrer_partie(pa, 1, '{"coups":[]}');
    raise exception 'ÉCHEC partie_ecrasee';
  exception when raise_exception then if sqlerrm <> 'partie_modifiee' then raise; end if; end;
  r := public.conclure_partie(pa, d, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(moi), 'rang', 1, 'score', 1), jsonb_build_object('joueurs', jsonb_build_array(leo), 'rang', 2, 'score', 0)));
  if public.conclure_partie(pa, d, '[]') <> r then raise exception 'ÉCHEC partie_conclue_deux_fois'; end if;
  if (select count(*) from public.resultats where groupe_id = g and statut = 'confirme' and auto) <> 1 then raise exception 'ÉCHEC partie_resultat'; end if;
  begin
    perform public.abandonner_partie(pa);
    raise exception 'ÉCHEC partie_finie_abandonnee';
  exception when raise_exception then if sqlerrm <> 'partie_modifiee' then raise; end if; end;
  pa := public.ouvrir_partie(g, '{"coups":[]}');
  perform set_config('test.partie', pa::text, true);
  -- retiré par erreur : on le remet, ou on réécrit son nom ; c'est le même joueur
  perform public.retirer_pote(leo);
  perform public.remettre_pote(leo);
  if not (select actif from public.v_joueurs where id = leo) then raise exception 'ÉCHEC remettre_pote'; end if;
  perform public.retirer_pote(leo);
  if public.ajouter_potes(g, array['léo']) <> 1 then raise exception 'ÉCHEC pote_revenu'; end if;
  if not (select actif from public.v_joueurs where id = leo) then raise exception 'ÉCHEC pote_revenu_actif'; end if;
  update public.disciplines set regles = 'Pas de roulette.', modele = 'babyfoot', nom = 'Baby du mardi' where groupe_id = g and nom = 'Babyfoot';
  if not exists (select 1 from public.disciplines where groupe_id = g and regles = 'Pas de roulette.') then raise exception 'ÉCHEC regles_maison'; end if;
  begin
    update public.parties set statut = 'finie' where id = pa;
    raise exception 'ÉCHEC partie_ecriture_directe';
  exception when insufficient_privilege then null; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$
declare q text; g text := current_setting('test.gp'); pa text := current_setting('test.partie');
begin
  if exists (select 1 from public.parties) then raise exception 'ÉCHEC partie_etranger_lit'; end if;
  foreach q in array array[
    format('select public.ouvrir_partie(%L, ''{}'')', g), format('select public.enregistrer_partie(%L, 1, ''{}'')', pa),
    format('select public.conclure_partie(%L, null, ''[]'')', pa), format('select public.abandonner_partie(%L)', pa)] loop
    begin
      execute q;
      raise exception 'ÉCHEC etranger_partie : %', q;
    exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  end loop;
end $$;

-- ===== Groupes : archiver, refaire, retirer ce qui n'a jamais servi =====
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare g uuid; n uuid; d uuid; b uuid;
begin
  g := public.creer_groupe('Vacances 2026');
  perform public.ajouter_potes(g, array['Tom', 'Zoé']);
  insert into public.disciplines (groupe_id, nom, mode, unite, sens, categorie) values (g, 'Sieste', 'performance', 'temps', 'max', 'Repos') returning id into d;
  if not public.retirer_discipline(d) then raise exception 'ÉCHEC discipline_effacee'; end if;
  if not 'Sieste' = any ((select idees_cachees from public.groupes where id = g)::text[]) then raise exception 'ÉCHEC idee_cachee'; end if;
  perform public.montrer_idees(g);
  select id into b from public.disciplines where groupe_id = g and nom = 'Babyfoot';
  perform public.saisir_resultat(g, b, jsonb_build_array(
    jsonb_build_object('rang', 1, 'joueurs', jsonb_build_array((select id from public.v_joueurs where groupe_id = g and nom = 'Tom'))),
    jsonb_build_object('rang', 2, 'joueurs', jsonb_build_array((select id from public.v_joueurs where groupe_id = g and nom = 'Zoé')))));
  if public.retirer_discipline(b) then raise exception 'ÉCHEC historique_efface'; end if;
  if not (select archivee from public.disciplines where id = b) then raise exception 'ÉCHEC discipline_rangee'; end if;
  n := public.refaire_groupe(g, 'Vacances 2027', true);
  if (select count(*) from public.v_joueurs where groupe_id = n and actif) <> 3 then raise exception 'ÉCHEC edition_potes'; end if;
  if (select count(*) from public.disciplines where groupe_id = n) <> 2 then raise exception 'ÉCHEC edition_jeux'; end if;
  if exists (select 1 from public.resultats where groupe_id = n) then raise exception 'ÉCHEC edition_scores'; end if;
  begin
    perform public.ajouter_potes(g, array['Tard']);
    raise exception 'ÉCHEC archive_ecriture';
  exception when raise_exception then if sqlerrm <> 'groupe_archive' then raise; end if; end;
  perform public.archiver_groupe(g, false);
  perform public.ajouter_potes(g, array['Tard']);
  begin
    update public.groupes set archive_le = now() where id = g;
    raise exception 'ÉCHEC archive_directe';
  exception when insufficient_privilege then null; end;
  perform set_config('test.ge', g::text, true);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$
declare q text; g text := current_setting('test.ge'); h text := current_setting('test.g');
begin
  foreach q in array array[
    format('select public.archiver_groupe(%L, true)', g), format('select public.refaire_groupe(%L, ''Vol'', false)', g),
    format('select public.cacher_idee(%L, ''5 km'')', g), format('select public.montrer_idees(%L)', g),
    format('select public.retirer_discipline((select id from public.disciplines where groupe_id = %L limit 1))', h)] loop
    begin
      execute q;
      raise exception 'ÉCHEC etranger_groupe : %', q;
    exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  end loop;
end $$;
-- Un simple membre n'archive pas le groupe des autres.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.archiver_groupe(current_setting('test.g')::uuid, true);
  raise exception 'ÉCHEC membre_archive';
exception when raise_exception then if sqlerrm <> 'pas_proprietaire' then raise; end if; end $$;

-- ===== Objectifs perso de l'année : partage, avancement, droits =====
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare
  g uuid := current_setting('test.g')::uuid; an int := extract(year from now() at time zone 'Europe/Paris');
  prive uuid; course uuid; total uuid; futur uuid; d uuid; x record;
begin
  insert into public.disciplines (groupe_id, nom, mode, unite, sens, categorie) values (g, 'Épreuve Été', 'performance', 'temps', 'min', 'Tests') returning id into d;
  perform public.saisir_performance(g, d, current_setting('test.jp')::uuid, 3000, public.debut_annee(an) - interval '10 days');
  course := public.creer_objectif_perso(an, 'marque', 'epreuve ete', 2700, 'temps', 'min', null, g);
  select * into x from public.v_objectifs_perso where id = course;
  if x.depart <> 3000 or x.actuel is not null or x.atteint_le is not null then raise exception 'ÉCHEC perso_depart'; end if;
  perform public.saisir_performance(g, d, current_setting('test.jp')::uuid, 2800, public.debut_annee(an));
  perform public.saisir_performance(g, d, current_setting('test.jp')::uuid, 2690, now());
  select * into x from public.v_objectifs_perso where id = course;
  if x.actuel <> 2690 or x.atteint_le is null or x.groupes <> array[g] then raise exception 'ÉCHEC perso_marque'; end if;
  total := public.creer_objectif_perso(an, 'total', 'Courir', 100, 'points', 'max', 'km', g);
  perform public.avancer_objectif_perso(total, 60);
  perform public.avancer_objectif_perso(total, 50);
  if (select actuel <> 110 or atteint_le is null from public.v_objectifs_perso where id = total) then raise exception 'ÉCHEC perso_total'; end if;
  perform public.annuler_avancee(total);
  if (select actuel <> 60 or atteint_le is not null from public.v_objectifs_perso where id = total) then raise exception 'ÉCHEC perso_annuler'; end if;
  prive := public.creer_objectif_perso(an, 'total', 'Secret', 1, 'points', 'max');
  futur := public.creer_objectif_perso(an + 1, 'total', 'Lire', 12, 'points', 'max', 'livres');
  begin
    perform public.avancer_objectif_perso(futur, 1);
    raise exception 'ÉCHEC perso_trop_tot';
  exception when raise_exception then if sqlerrm <> 'annee_pas_commencee' then raise; end if; end;
  begin
    perform public.creer_objectif_perso(an + 2, 'total', 'Loin', 1, 'points', 'max');
    raise exception 'ÉCHEC perso_annee';
  exception when raise_exception then if sqlerrm <> 'annee_invalide' then raise; end if; end;
  begin
    insert into public.objectifs_perso (user_id, annee, genre, nom, cible, unite, sens) values (auth.uid(), an, 'total', 'Direct', 1, 'points', 'max');
    raise exception 'ÉCHEC perso_ecriture_directe';
  exception when insufficient_privilege then null; end;
  if (select count(*) from public.v_objectifs_perso) <> 4 then raise exception 'ÉCHEC perso_les_miens'; end if;
  perform set_config('test.op', total::text, true);
end $$;
-- Un membre voit ce qui est partagé, avec l'avancement, jamais le reste ; il ne touche à rien.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare q text; o text := current_setting('test.op'); g text := current_setting('test.g');
begin
  if (select array_agg(nom order by nom) from public.v_objectifs_perso) <> array['Courir', 'epreuve ete'] then raise exception 'ÉCHEC perso_partages'; end if;
  if (select actuel from public.v_objectifs_perso where id = o::uuid) <> 60 then raise exception 'ÉCHEC perso_avancement_partage'; end if;
  if exists (select 1 from public.objectifs_perso_avancees) then raise exception 'ÉCHEC perso_detail_visible'; end if;
  foreach q in array array[
    format('select public.avancer_objectif_perso(%L, 1)', o), format('select public.annuler_avancee(%L)', o),
    format('select public.supprimer_objectif_perso(%L)', o), format('select public.partager_objectif_perso(%L, %L, false)', o, g)] loop
    begin
      execute q;
      raise exception 'ÉCHEC perso_autrui : %', q;
    exception when raise_exception then if sqlerrm <> 'objectif_perso_refuse' then raise; end if; end;
  end loop;
end $$;
-- Un étranger et un membre retiré ne voient rien ; on ne partage pas dans un groupe où l'on n'est pas.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true); end $$;
do $$ begin if exists (select 1 from public.v_objectifs_perso) then raise exception 'ÉCHEC perso_retire'; end if; end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$ begin
  if exists (select 1 from public.v_objectifs_perso) or exists (select 1 from public.objectifs_perso_partages) then raise exception 'ÉCHEC perso_etranger'; end if;
  if exists (select 1 from public.avancement_objectif(current_setting('test.op')::uuid)) then raise exception 'ÉCHEC perso_avancement_etranger'; end if;
  perform public.creer_objectif_perso(extract(year from now() at time zone 'Europe/Paris')::int, 'total', 'Intrus', 1, 'points', 'max', null, current_setting('test.g')::uuid);
  raise exception 'ÉCHEC perso_partage_etranger';
exception when raise_exception then if sqlerrm <> 'pas_membre' then raise; end if; end $$;
-- ===== 17 : mots, courbe, entraînements, défi à toute la bande, retour dans le groupe =====
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare o uuid := current_setting('test.op')::uuid; g uuid := current_setting('test.g')::uuid; c uuid;
begin
  if (select array_agg(valeur) from public.courbe_objectif(o)) <> array[60::numeric] then raise exception 'ÉCHEC courbe_total'; end if;
  select id into c from public.v_objectifs_perso where nom = 'epreuve ete';
  if (select array_agg(valeur) from public.courbe_objectif(c)) <> array[2800::numeric, 2690::numeric] then raise exception 'ÉCHEC courbe_marque'; end if;
  for i in 1..5 loop perform public.ecrire_mot(o, g, ' Allez ' || i || ' '); end loop;
  begin
    perform public.ecrire_mot(o, g, 'Encore');
    raise exception 'ÉCHEC mots_limite';
  exception when raise_exception then if sqlerrm <> 'trop_de_mots' then raise; end if; end;
  begin
    insert into public.mots (objectif_id, groupe_id, auteur, texte) values (o, g, auth.uid(), 'Direct');
    raise exception 'ÉCHEC mot_direct';
  exception when insufficient_privilege then null; end;
  perform public.effacer_mot((select id from public.mots where texte = 'Allez 1'));
  perform public.noter_entrainement('501', 21, 0, 140);
  if (select count(*) from public.entrainements) <> 1 then raise exception 'ÉCHEC entrainement'; end if;
  perform public.effacer_entrainement(public.noter_entrainement('flipper', 1, 0, p_score => 1250000));
  begin
    perform public.noter_entrainement('Flipper !', 1, 0);
    raise exception 'ÉCHEC entrainement_genre';
  exception when check_violation then null; end;
  begin
    perform public.noter_entrainement('501', 0, 0);
    raise exception 'ÉCHEC entrainement_invalide';
  exception when check_violation then null; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare o uuid := current_setting('test.op')::uuid; g uuid := current_setting('test.g')::uuid; n int; k int;
begin
  if (select count(*) from public.mots) <> 4 then raise exception 'ÉCHEC mots_recus'; end if;
  perform public.effacer_mot((select id from public.mots limit 1));
  if exists (select 1 from public.entrainements) then raise exception 'ÉCHEC entrainement_prive'; end if;
  begin
    perform public.ecrire_mot(o, g, 'À moi-même');
    raise exception 'ÉCHEC mot_a_soi';
  exception when raise_exception then if sqlerrm <> 'objectif_perso_refuse' then raise; end if; end;
  begin
    perform public.rappeler_objectifs();
    raise exception 'ÉCHEC rappel_appelable';
  exception when insufficient_privilege then null; end;
  select count(*) - 1 into k from public.v_joueurs where groupe_id = g and actif;
  n := public.lancer_defi_bande(g, current_setting('test.baby')::uuid, now() + interval '2 days', null, 'Vaisselle');
  if n <> k or (select count(*) from public.defis where gage = 'Vaisselle' and statut <> 'annule') <> k then raise exception 'ÉCHEC defi_bande'; end if;
  perform set_config('test.dfb', (select id::text from public.defis where gage = 'Vaisselle' limit 1), true);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.annuler_defi_bande(current_setting('test.dfb')::uuid);
  raise exception 'ÉCHEC defi_bande_autrui';
exception when raise_exception then if sqlerrm <> 'annulation_defi_refusee' then raise; end if; end $$;
do $$ begin
  perform public.reintegrer_membre(current_setting('test.g')::uuid, '00000000-0000-0000-0000-00000000000d');
  raise exception 'ÉCHEC retour_par_membre';
exception when raise_exception then if sqlerrm <> 'pas_proprietaire' then raise; end if; end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true); end $$;
do $$ begin
  if exists (select 1 from public.mots) or exists (select 1 from public.courbe_objectif(current_setting('test.op')::uuid)) then raise exception 'ÉCHEC mots_retire'; end if;
  perform public.rejoindre_groupe(current_setting('test.code'));
  raise exception 'ÉCHEC retour_du_retire';
exception when raise_exception then if sqlerrm <> 'membre_retire' then raise; end if; end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.annuler_defi_bande(current_setting('test.dfb')::uuid);
  if exists (select 1 from public.defis where gage = 'Vaisselle' and statut <> 'annule') then raise exception 'ÉCHEC defi_bande_annule'; end if;
  perform public.reintegrer_membre(current_setting('test.g')::uuid, '00000000-0000-0000-0000-00000000000d');
end $$;
-- Réintégré, il part de lui-même, puis revient avec un lien ; son propriétaire ne peut pas le remettre de force.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true); end $$;
do $$ begin
  if not exists (select 1 from public.groupes where id = current_setting('test.g')::uuid) then raise exception 'ÉCHEC reintegrer'; end if;
  perform public.quitter_groupe(current_setting('test.g')::uuid);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.reintegrer_membre(current_setting('test.g')::uuid, '00000000-0000-0000-0000-00000000000d');
  raise exception 'ÉCHEC retour_force';
exception when raise_exception then if sqlerrm <> 'retour_refuse' then raise; end if; end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.rejoindre_groupe(current_setting('test.code'));
  if (select count(*) from public.joueurs where groupe_id = current_setting('test.g')::uuid and user_id = auth.uid()) <> 1 then raise exception 'ÉCHEC retour_par_lien'; end if;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$ begin perform public.retirer_membre(current_setting('test.g')::uuid, '00000000-0000-0000-0000-00000000000d'); end $$;
-- Rappel du mois : une notification par personne abonnée qui a encore un objectif à tenir.
reset role;
do $$ begin
  insert into public.abonnements_push (endpoint, user_id, p256dh, auth) values ('https://test.invalid/rappel', '00000000-0000-0000-0000-00000000000a', 'x', 'y');
  perform public.rappeler_objectifs();
  if (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-00000000000a' and titre like 'Tes objectifs %' and texte = 'Encore 2 à tenir. Mets tes totaux à jour.') <> 1
  then raise exception 'ÉCHEC rappel'; end if;
end $$;
-- ===== 22 : paris longs, réponses scellées après un mois, rappels =====
set local role authenticated;
do $$
declare g uuid := current_setting('test.g')::uuid; x uuid;
begin
  x := public.creer_pari(g, 'Dans dix ans', array['Oui', 'Non'], now() + interval '10 years');
  perform set_config('test.long', x::text, true);
  if not exists (select 1 from public.paris where id = x and ferme_le < now() + interval '31 days' and verdict_le > now() + interval '9 years') then raise exception 'ÉCHEC pari_long'; end if;
  x := public.creer_pari(g, 'Dans une semaine', array['Oui', 'Non'], now() + interval '7 days');
  if not exists (select 1 from public.paris where id = x and ferme_le = verdict_le) then raise exception 'ÉCHEC pari_court'; end if;
  perform public.annuler_pari(x);
  begin
    perform public.creer_pari(g, 'Trop loin', array['Oui', 'Non'], now() + interval '51 years');
    raise exception 'ÉCHEC pari_trop_loin';
  exception when raise_exception then if sqlerrm <> 'date_invalide' then raise; end if; end;
  begin
    perform public.rappeler_paris();
    raise exception 'ÉCHEC rappel_paris_appelable';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$
declare n int;
begin
  if (select array_agg(public.rappel_pari('2027-01-01', '2037-01-01', j::date) order by j) from unnest(array['2027-01-01', '2028-01-01', '2028-02-01', '2036-01-01', '2036-12-25', '2037-01-01', '2037-01-08', '2037-02-01']::date[]) j)
     is distinct from array[null, 'Encore 9 ans', null, 'Plus qu’un an', 'Verdict dans une semaine', 'C’est le jour du verdict', 'Alors, qui avait raison ?', null] then raise exception 'ÉCHEC rappel_annuel'; end if;
  if (select array_agg(public.rappel_pari('2027-01-10', '2027-07-01', j::date) order by j) from unnest(array['2027-01-15', '2027-02-01', '2027-06-01', '2027-06-02']::date[]) j)
     is distinct from array[null, 'Encore 5 mois', 'Plus qu’un mois', null] then raise exception 'ÉCHEC rappel_mensuel'; end if;
  if public.rappel_pari('2027-01-01', '2027-01-08', '2027-01-01') is not null or public.rappel_pari('2027-01-01', '2027-01-08', '2027-01-08') is null then raise exception 'ÉCHEC rappel_court'; end if;
  update public.paris set cree_le = now() - interval '5 years', verdict_le = now() + interval '3 years' where id = current_setting('test.long')::uuid;
  perform public.rappeler_paris();
  select count(*) into n from public.notifications where user_id = '00000000-0000-0000-0000-00000000000a' and titre = 'Encore 3 ans' and texte = 'Dans dix ans';
  if n <> 1 then raise exception 'ÉCHEC rappel_paris'; end if;
  delete from public.paris where id = current_setting('test.long')::uuid;
end $$;
-- Nouvelle édition avec les objectifs à points.
set local role authenticated;
do $$
declare g uuid; n uuid; d uuid;
begin
  g := public.creer_groupe('Course');
  insert into public.disciplines (groupe_id, nom, mode, unite, sens, categorie) values (g, '10 km', 'performance', 'temps', 'min', 'Course') returning id into d;
  perform public.proposer_objectif(g, d, 3000, 30);
  n := public.refaire_groupe(g, 'Course 2', false, true);
  if (select count(*) from public.objectifs where groupe_id = n and points = 30 and accepte_le is not null and discipline_id <> d) <> 1 then raise exception 'ÉCHEC edition_objectifs'; end if;
  n := public.refaire_groupe(g, 'Course 3', false);
  if exists (select 1 from public.objectifs where groupe_id = n) then raise exception 'ÉCHEC edition_sans_objectifs'; end if;
end $$;

-- Partage repris : le groupe ne voit plus l'objectif.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$ begin perform public.partager_objectif_perso(current_setting('test.op')::uuid, current_setting('test.g')::uuid, false); end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin if exists (select 1 from public.v_objectifs_perso where nom = 'Courir') then raise exception 'ÉCHEC perso_partage_repris'; end if; end $$;

-- ===== 20 : « Je vais le battre », photo d'une partie, enjeux, gages, titres =====
-- M crée un groupe, E le rejoint, Léo n'a pas de compte ; P reste dehors.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid; l uuid; moi uuid; d uuid;
begin
  g := public.creer_groupe('Ambiance');
  perform public.ajouter_potes(g, array['Léo']);
  select id into l from public.joueurs where groupe_id = g and nom = 'Léo';
  select id into moi from public.joueurs where groupe_id = g and user_id = auth.uid();
  insert into public.disciplines (groupe_id, nom) values (g, 'Monopoly') returning id into d;
  perform set_config('test.ag', g::text, true); perform set_config('test.al', l::text, true); perform set_config('test.am', moi::text, true); perform set_config('test.aj', d::text, true);
  insert into public.disciplines (groupe_id, nom, mode, unite, sens) values (g, '5 km', 'performance', 'temps', 'min') returning id into d;
  perform set_config('test.ar', d::text, true);
  insert into storage.objects (bucket_id, name, owner, owner_id) values ('preuves', g || '/a1.jpg', auth.uid(), auth.uid()::text), ('preuves', g || '/a2.jpg', auth.uid(), auth.uid()::text);
  begin
    perform public.annoncer_record(d, 7);
    raise exception 'ÉCHEC annonce_sans_record';
  exception when raise_exception then if sqlerrm <> 'annonce_refusee' then raise; end if; end;
  perform public.saisir_performance(g, d, moi, 1400, null, g || '/a1.jpg');
  begin
    perform public.annoncer_record(d, 7);
    raise exception 'ÉCHEC annonce_contre_soi';
  exception when raise_exception then if sqlerrm <> 'annonce_refusee' then raise; end if; end;
  perform set_config('test.ac', public.creer_invitation(g), true);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.ag')::uuid; d uuid := current_setting('test.ar')::uuid; e uuid; a uuid; p uuid;
begin
  perform public.rejoindre_groupe(current_setting('test.ac'));
  e := public.mon_joueur(g);
  perform set_config('test.ae', e::text, true);
  a := public.annoncer_record(d, 7);
  begin
    perform public.annoncer_record(d, 30);
    raise exception 'ÉCHEC annonce_double';
  exception when raise_exception then if sqlerrm <> 'annonce_deja_la' then raise; end if; end;
  perform public.saisir_performance(g, d, e, 1450);
  if (select etat from public.v_annonces where id = a) <> 'en_cours' then raise exception 'ÉCHEC annonce_pas_tenue'; end if;
  p := public.saisir_performance(g, d, e, 1390);
  perform set_config('test.ap', p::text, true); perform set_config('test.aa', a::text, true);
  if (select valeur from public.v_annonces where id = a) <> 1400 then raise exception 'ÉCHEC annonce_valeur'; end if;
  begin
    insert into public.annonces (groupe_id, discipline_id, joueur_id, valeur, limite) values (g, d, e, 1, now());
    raise exception 'ÉCHEC annonce_directe';
  exception when insufficient_privilege then null; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare
  g uuid := current_setting('test.ag')::uuid; j uuid := current_setting('test.aj')::uuid; m uuid := current_setting('test.am')::uuid; l uuid := current_setting('test.al')::uuid;
  pa uuid; r uuid; r2 uuid; t record;
begin
  perform public.confirmer_performance(current_setting('test.ap')::uuid);
  if (select etat from public.v_annonces where id = current_setting('test.aa')::uuid) <> 'tenue' then raise exception 'ÉCHEC annonce_tenue'; end if;
  begin
    perform public.retirer_annonce(current_setting('test.aa')::uuid);
    raise exception 'ÉCHEC annonce_d_un_autre';
  exception when raise_exception then if sqlerrm <> 'annonce_refusee' then raise; end if; end;

  -- Gage surprise : tiré dans la liste du groupe, dû par le dernier, marqué fait par un autre.
  perform public.ajouter_gage(g, '  Faire   la vaisselle ');
  perform public.ajouter_gage(g, 'faire la vaisselle');
  if (select count(*) from public.idees_gages where groupe_id = g) <> 1 then raise exception 'ÉCHEC gage_double'; end if;
  pa := public.ouvrir_partie(g, '{"coups":[],"enjeu":"gage"}');
  r := public.conclure_partie(pa, j, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(l), 'rang', 2)));
  if (select gage from public.v_gages where source = 'match' and source_id = r and joueur_id = l and not honore) is distinct from 'Faire la vaisselle' then raise exception 'ÉCHEC gage_surprise'; end if;
  if (select count(*) from public.v_gages where source = 'match' and source_id = r) <> 1 then raise exception 'ÉCHEC gage_dernier'; end if;
  perform public.honorer_gage('match', r, l);
  if exists (select 1 from public.v_gages where source_id = r and not honore) then raise exception 'ÉCHEC gage_match_fait'; end if;
  perform set_config('test.am1', r::text, true);
end $$;
-- Même transaction, même heure : ce premier match est reculé, pour que l'ordre soit sûr.
reset role;
update public.resultats set joue_le = now() - interval '2 hours' where id = current_setting('test.am1')::uuid;
set local role authenticated;
do $$
declare
  g uuid := current_setting('test.ag')::uuid; j uuid := current_setting('test.aj')::uuid; m uuid := current_setting('test.am')::uuid; l uuid := current_setting('test.al')::uuid;
  pa uuid; r uuid := current_setting('test.am1')::uuid; r2 uuid; t record;
begin
  pa := public.ouvrir_partie(g, '{"coups":[],"enjeu":"chambres"}');
  r2 := public.conclure_partie(pa, j, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(l), 'rang', 1)));
  if (select enjeu from public.resultats where id = r2) <> '{"genre":"chambres"}' or exists (select 1 from public.v_gages where source_id = r2) then raise exception 'ÉCHEC enjeu_chambres'; end if;

  -- Titre : gagné, défendu sur une égalité, puis perdu face à Léo ; un match sans le tenant ne change rien.
  select * into t from public.titres(g) where discipline_id = j;
  if t.joueurs <> array[m] or t.defenses <> 1 or t.resultat_id <> r then raise exception 'ÉCHEC titre_defendu'; end if;

  -- Photo : une seule, effacée par son auteur.
  perform public.ajouter_photo(r, g || '/a2.jpg');
  begin
    perform public.ajouter_photo(r, g || '/a2.jpg');
    raise exception 'ÉCHEC photo_double';
  exception when raise_exception then if sqlerrm <> 'photo_deja_la' then raise; end if; end;
  if (select photo_chemin from public.titres(g) where discipline_id = j) is null then raise exception 'ÉCHEC titre_photo'; end if;
  perform public.saisir_resultat(g, j, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(l), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 2)), now() - interval '1 hour');
  if (select joueurs from public.titres(g) where discipline_id = j) <> array[l] then raise exception 'ÉCHEC titre_perdu'; end if;
  perform public.saisir_resultat(g, j, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.ae')), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 2)), now() - interval '30 minutes');
  if (select joueurs from public.titres(g) where discipline_id = j) <> array[l] then raise exception 'ÉCHEC titre_sans_tenant'; end if;
end $$;
-- E, membre, ne retire pas la photo d'un autre ; P, étranger, ne voit ni ne fait rien.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.retirer_photo(current_setting('test.am1')::uuid);
  raise exception 'ÉCHEC photo_d_un_autre';
exception when raise_exception then if sqlerrm <> 'photo_refusee' then raise; end if; end $$;
do $$ begin perform public.quitter_groupe(current_setting('test.ag')::uuid); end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare q text; g text := current_setting('test.ag');
begin
  if exists (select 1 from public.v_annonces where groupe_id = g::uuid) or exists (select 1 from public.idees_gages where groupe_id = g::uuid)
     or exists (select 1 from public.titres(g::uuid)) or exists (select 1 from public.v_gages where groupe_id = g::uuid) then raise exception 'ÉCHEC etranger_ambiance'; end if;
  foreach q in array array[
    format('select public.annoncer_record(%L, 7)', current_setting('test.ar')), format('select public.ajouter_gage(%L, ''Chanter'')', g),
    format('select public.ajouter_photo(%L, %L)', current_setting('test.am1'), g || '/a2.jpg'), format('select public.retirer_annonce(%L)', current_setting('test.aa')),
    format('select public.honorer_gage(''match'', %L, %L)', current_setting('test.am1'), current_setting('test.al'))] loop
    begin
      execute q;
      raise exception 'ÉCHEC etranger_ambiance : %', q;
    exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  end loop;
end $$;
-- Nouvelle édition : la liste de gages suit. Photo retirée : plus de chemin.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare n uuid;
begin
  n := public.refaire_groupe(current_setting('test.ag')::uuid, 'Ambiance 2', false);
  if (select count(*) from public.idees_gages where groupe_id = n) <> 1 then raise exception 'ÉCHEC edition_gages'; end if;
  perform public.retirer_photo(current_setting('test.am1')::uuid);
  if (select photo_chemin from public.resultats where id = current_setting('test.am1')::uuid) is not null then raise exception 'ÉCHEC photo_retiree'; end if;
end $$;

-- ===== 21 : tournois, notes et photos d'une longue partie =====
-- M crée un groupe avec Léo, Ana et Bob sans compte ; E le rejoint ; P reste dehors.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid; d uuid; d2 uuid; m uuid; a uuid; b uuid; l uuid; t uuid; r uuid; r2 uuid; pa uuid; q text;
begin
  g := public.creer_groupe('Tournois');
  perform public.ajouter_potes(g, array['Léo', 'Ana', 'Bob']);
  select id into m from public.joueurs where groupe_id = g and user_id = auth.uid();
  select id into l from public.joueurs where groupe_id = g and nom = 'Léo'; select id into a from public.joueurs where groupe_id = g and nom = 'Ana'; select id into b from public.joueurs where groupe_id = g and nom = 'Bob';
  insert into public.disciplines (groupe_id, nom) values (g, 'Kubb') returning id into d;
  insert into public.disciplines (groupe_id, nom) values (g, 'Palet') returning id into d2;
  foreach q in array array[
    format('select public.creer_tournoi(%L, %L, ''arbre'', %L)', g, d, jsonb_build_array(jsonb_build_array(m), jsonb_build_array(l))),
    format('select public.creer_tournoi(%L, %L, ''arbre'', %L)', g, d, jsonb_build_array(jsonb_build_array(m), jsonb_build_array(l), jsonb_build_array(m))),
    format('select public.creer_tournoi(%L, %L, ''poule'', %L)', g, d, jsonb_build_array(jsonb_build_array(m), jsonb_build_array(l), jsonb_build_array(a))),
    format('select public.creer_tournoi(%L, %L, ''arbre'', %L)', g, d, jsonb_build_array(jsonb_build_array(m), jsonb_build_array(l), jsonb_build_array(gen_random_uuid()))),
    format('select public.creer_tournoi(%L, %L, ''arbre'', %L)', g, d, jsonb_build_array(jsonb_build_array(m), jsonb_build_array(l), jsonb_build_array()))] loop
    begin
      execute q;
      raise exception 'ÉCHEC tournoi_invalide : %', q;
    exception when raise_exception then if sqlerrm not in ('tournoi_invalide', 'tournoi_taille') then raise; end if; end;
  end loop;
  t := public.creer_tournoi(g, d, 'arbre', jsonb_build_array(jsonb_build_array(m), jsonb_build_array(l), jsonb_build_array(a), jsonb_build_array(b)));

  -- Un match noté à la main prend sa place ; un match d'un autre jeu, ou de gens hors du tournoi, non ; une place ne sert qu'une fois.
  r := public.saisir_resultat(g, d, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(b), 'rang', 1)));
  perform public.lier_tournoi(r, t, 'a-0-0');
  r2 := public.saisir_resultat(g, d2, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(b), 'rang', 2)));
  begin
    perform public.lier_tournoi(r2, t, 'a-0-1');
    raise exception 'ÉCHEC tournoi_autre_jeu';
  exception when raise_exception then if sqlerrm <> 'tournoi_invalide' then raise; end if; end;
  r2 := public.saisir_resultat(g, d, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(m, l), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(b), 'rang', 2)));
  begin
    perform public.lier_tournoi(r2, t, 'a-0-1');
    raise exception 'ÉCHEC tournoi_autres_camps';
  exception when raise_exception then if sqlerrm <> 'tournoi_invalide' then raise; end if; end;
  -- L'égalité du tableau se rejoue, comptée dans l'app : la nouvelle partie prend la place.
  pa := public.ouvrir_partie(g, jsonb_build_object('coups', jsonb_build_array(), 'tournoi', jsonb_build_object('id', t, 'match', 'a-0-0')));
  r2 := public.conclure_partie(pa, d, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(b), 'rang', 2)));
  if (select id from public.resultats where tournoi_id = t and tournoi_match = 'a-0-0') is distinct from r2 then raise exception 'ÉCHEC tournoi_rejoue'; end if;
  r := public.saisir_resultat(g, d, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 2), jsonb_build_object('joueurs', jsonb_build_array(b), 'rang', 1)));
  begin
    perform public.lier_tournoi(r, t, 'a-0-0');
    raise exception 'ÉCHEC tournoi_place_prise';
  exception when raise_exception then if sqlerrm <> 'match_deja_joue' then raise; end if; end;
  -- Même place, comptée sur un autre téléphone : le match compte, hors tournoi.
  pa := public.ouvrir_partie(g, jsonb_build_object('coups', jsonb_build_array(), 'tournoi', jsonb_build_object('id', t, 'match', 'a-0-0')));
  r := public.conclure_partie(pa, d, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 2), jsonb_build_object('joueurs', jsonb_build_array(b), 'rang', 1)));
  if r is null or (select tournoi_id from public.resultats where id = r) is not null then raise exception 'ÉCHEC tournoi_en_double'; end if;
  begin
    insert into public.tournois (groupe_id, discipline_id, formule, camps) values (g, d, 'arbre', '[]');
    raise exception 'ÉCHEC tournoi_direct';
  exception when insufficient_privilege then null; end;

  -- Longue partie : un mot, une photo, pas de note vide.
  insert into storage.objects (bucket_id, name, owner, owner_id) values ('preuves', g || '/p1.jpg', auth.uid(), auth.uid()::text);
  pa := public.ouvrir_partie(g, '{"coups":[]}');
  perform public.noter_partie(pa, '  C’est à Bob de jouer. ', g || '/p1.jpg');
  if (select texte from public.notes_partie where partie_id = pa) <> 'C’est à Bob de jouer.' then raise exception 'ÉCHEC note_texte'; end if;
  begin
    perform public.noter_partie(pa, '   ');
    raise exception 'ÉCHEC note_vide';
  exception when raise_exception then if sqlerrm <> 'note_vide' then raise; end if; end;
  begin
    perform public.noter_partie(pa, null, g || '/inconnue.jpg');
    raise exception 'ÉCHEC note_photo';
  exception when raise_exception then if sqlerrm <> 'preuve_invalide' then raise; end if; end;
  perform set_config('test.tg', g::text, true); perform set_config('test.tt', t::text, true); perform set_config('test.tp', pa::text, true); perform set_config('test.td', d::text, true);
  perform set_config('test.tm', m::text, true); perform set_config('test.tl', l::text, true); perform set_config('test.tr', r::text, true);
  perform set_config('test.tc', public.creer_invitation(g), true);
end $$;
-- Une partie avec note tient plus de 7 jours ; sans note, elle est abandonnée.
reset role;
insert into public.parties (groupe_id, etat, maj_le) values (current_setting('test.tg')::uuid, '{"coups":[]}', now() - interval '8 days');
update public.parties set maj_le = now() - interval '8 days' where id = current_setting('test.tp')::uuid;
set local role authenticated;
-- E, membre : il voit tout, n'efface ni la note ni le tournoi des autres ; inscrit dans un tournoi, il ne change plus de profil.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.tg')::uuid; e uuid; t uuid;
begin
  perform public.rejoindre_groupe(current_setting('test.tc'));
  e := public.mon_joueur(g);
  perform public.ouvrir_partie(g, '{"coups":[]}');
  if (select count(*) from public.parties where groupe_id = g and statut = 'en_cours') <> 2 or (select statut from public.parties where id = current_setting('test.tp')::uuid) <> 'en_cours' then raise exception 'ÉCHEC longue_partie'; end if;
  begin
    perform public.retirer_note((select id from public.notes_partie where groupe_id = g));
    raise exception 'ÉCHEC note_d_un_autre';
  exception when raise_exception then if sqlerrm <> 'note_refusee' then raise; end if; end;
  begin
    perform public.supprimer_tournoi(current_setting('test.tt')::uuid);
    raise exception 'ÉCHEC tournoi_d_un_autre';
  exception when raise_exception then if sqlerrm <> 'tournoi_refuse' then raise; end if; end;
  t := public.creer_tournoi(g, current_setting('test.td')::uuid, 'championnat', jsonb_build_array(jsonb_build_array(e), jsonb_build_array(current_setting('test.tm')), jsonb_build_array(current_setting('test.tl'))));
  begin
    perform public.reprendre_pote((select id from public.joueurs where groupe_id = g and nom = 'Ana'));
    raise exception 'ÉCHEC profil_en_tournoi';
  exception when raise_exception then if sqlerrm <> 'deja_joue' then raise; end if; end;
  perform public.supprimer_tournoi(t);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare q text; g text := current_setting('test.tg');
begin
  if exists (select 1 from public.tournois where groupe_id = g::uuid) or exists (select 1 from public.notes_partie where groupe_id = g::uuid) then raise exception 'ÉCHEC etranger_tournoi'; end if;
  foreach q in array array[
    format('select public.creer_tournoi(%L, %L, ''arbre'', ''[]'')', g, current_setting('test.td')), format('select public.supprimer_tournoi(%L)', current_setting('test.tt')),
    format('select public.lier_tournoi(%L, %L, ''a-0-1'')', current_setting('test.tr'), current_setting('test.tt')), format('select public.noter_partie(%L, ''Coucou'')', current_setting('test.tp'))] loop
    begin
      execute q;
      raise exception 'ÉCHEC etranger_tournoi : %', q;
    exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
  end loop;
end $$;
-- M exporte ses données, puis supprime son tournoi : ses matchs restent. Il retire sa note.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare n int;
begin
  if not exists (select 1 from jsonb_array_elements(public.exporter_mes_donnees() -> 'groupes') x where x #>> '{groupe,id}' = current_setting('test.tg')
      and jsonb_array_length(x -> 'tournois') = 1 and jsonb_array_length(x -> 'mes_notes') = 1) then raise exception 'ÉCHEC export_tournoi'; end if;
  select count(*) into n from public.resultats where groupe_id = current_setting('test.tg')::uuid;
  perform public.supprimer_tournoi(current_setting('test.tt')::uuid);
  if (select count(*) from public.resultats where groupe_id = current_setting('test.tg')::uuid) <> n then raise exception 'ÉCHEC tournoi_matchs_restent'; end if;
  perform public.retirer_note((select id from public.notes_partie where partie_id = current_setting('test.tp')::uuid));
end $$;

-- ===== S7 : suppression de compte =====
-- P supprime son compte : M devient propriétaire, l'historique reste sous « Ancien membre ».
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$ begin perform public.supprimer_mon_compte(); end $$;
-- E crée un groupe seul puis supprime son compte : le groupe disparaît avec ses données.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$
declare g uuid;
begin
  g := public.creer_groupe('Solo');
  perform set_config('test.solo', g::text, true);
  perform public.ouvrir_soiree(g, 'Seul');
  perform public.supprimer_mon_compte();
end $$;

reset role;
do $$
declare g uuid := current_setting('test.g')::uuid;
begin
  if exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000a') then raise exception 'ÉCHEC compte_supprime'; end if;
  if (select role from public.membres where groupe_id = g and user_id = '00000000-0000-0000-0000-00000000000b') <> 'proprietaire'
  then raise exception 'ÉCHEC transmission_proprietaire'; end if;
  if (select nom from public.v_joueurs where id = current_setting('test.jp')::uuid) <> 'Ancien membre' then raise exception 'ÉCHEC ancien_membre'; end if;
  if (select count(*) from public.resultats where groupe_id = g and statut = 'confirme') <> 4 then raise exception 'ÉCHEC historique_garde'; end if;
  if exists (select 1 from public.objectifs_perso where user_id = '00000000-0000-0000-0000-00000000000a') then raise exception 'ÉCHEC perso_supprime'; end if;
  if exists (select 1 from public.mots where groupe_id = g) then raise exception 'ÉCHEC mots_supprimes'; end if;
  if exists (select 1 from public.groupes where id = current_setting('test.solo')::uuid) then raise exception 'ÉCHEC groupe_solo_supprime'; end if;
end $$;

-- ===== 23 : durée de la saison =====
reset role;
do $$
begin
  if public.debut_saison('annee', '2027-05-10') <> '2027-01-01' or public.debut_saison('trimestre', '2027-05-10') <> '2027-04-01'
     or public.debut_saison('annee', '2026-12-31 23:30+00') <> '2027-01-01' or public.debut_saison('jamais', now()) <> '2000-01-01' then raise exception 'ÉCHEC debut_saison'; end if;
end $$;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid; d uuid; a uuid; b uuid; i int;
begin
  g := public.creer_groupe('Saisons');
  perform set_config('test.sg', g::text, true);
  perform public.ajouter_potes(g, array['Zoé']);
  insert into public.disciplines (groupe_id, nom, mode) values (g, 'Kubb', 'match') returning id into d;
  a := public.mon_joueur(g);
  select id into b from public.v_joueurs where groupe_id = g and nom = 'Zoé';
  for i in 1..3 loop
    perform public.saisir_resultat(g, d, jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(a), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(b), 'rang', 2)),
      date_trunc('year', now()) - make_interval(days => 200 + i));
  end loop;
  if (select saison from public.groupes where id = g) <> 'annee' then raise exception 'ÉCHEC saison_defaut'; end if;
  if exists (select 1 from public.v_saison where groupe_id = g) then raise exception 'ÉCHEC saison_passee'; end if;
  if (select count(*) from public.v_champions where groupe_id = g and joueur_id = a and extract(month from saison) = 1) <> 1 then raise exception 'ÉCHEC champion_annee'; end if;
  update public.groupes set saison = 'jamais' where id = g;
  if (select nb from public.v_saison where groupe_id = g and joueur_id = a) <> 3 or exists (select 1 from public.v_champions where groupe_id = g) then raise exception 'ÉCHEC saison_jamais'; end if;
  begin
    update public.groupes set saison = 'siecle' where id = g;
    raise exception 'ÉCHEC saison_invalide';
  exception when check_violation then null; end;
  if (select saison from public.groupes where id = public.refaire_groupe(g, 'Saisons 2', false)) <> 'jamais' then raise exception 'ÉCHEC saison_edition'; end if;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$ begin
  update public.groupes set saison = 'annee' where id = current_setting('test.sg')::uuid;
  if found then raise exception 'ÉCHEC saison_etranger'; end if;
end $$;

-- ===== 24 : dates et auteurs =====
-- P et M dans un groupe neuf. P note un match et une marque datés d'aujourd'hui, M conteste, puis P corrige les dates.
reset role;
insert into auth.users (id, email, aud, role) values ('00000000-0000-0000-0000-0000000000e1', 'd1@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000e2', 'd2@test.invalid', 'authenticated', 'authenticated');
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare g uuid;
begin
  g := public.creer_groupe('Dates');
  perform set_config('test.dg', g::text, true);
  insert into public.disciplines (groupe_id, nom, mode) values (g, 'Kubb', 'match');
  insert into public.disciplines (groupe_id, nom, mode, unite, sens) values (g, 'Gainage', 'performance', 'temps', 'max');
end $$;
reset role;
do $$
declare g uuid := current_setting('test.dg')::uuid;
begin
  insert into public.membres (groupe_id, user_id, role, statut) values (g, '00000000-0000-0000-0000-0000000000e2', 'membre', 'actif') on conflict do nothing;
  insert into public.joueurs (groupe_id, user_id, nom) select g, '00000000-0000-0000-0000-0000000000e2', 'Dédé'
    where not exists (select 1 from public.joueurs where groupe_id = g and user_id = '00000000-0000-0000-0000-0000000000e2');
end $$;
set local role authenticated;
do $$
declare g uuid := current_setting('test.dg')::uuid; a uuid := public.mon_joueur(g); b uuid;
begin
  select id into b from public.joueurs where groupe_id = g and user_id = '00000000-0000-0000-0000-0000000000e2';
  perform set_config('test.dc', jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(a), 'rang', 1), jsonb_build_object('joueurs', jsonb_build_array(b), 'rang', 2))::text, true);
  perform set_config('test.dr', public.saisir_resultat(g, (select id from public.disciplines where groupe_id = g and nom = 'Kubb'), current_setting('test.dc')::jsonb)::text, true);
  perform set_config('test.dp', public.saisir_performance(g, (select id from public.disciplines where groupe_id = g and nom = 'Gainage'), a, 90)::text, true);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true); end $$;
do $$
declare r uuid := current_setting('test.dr')::uuid; p uuid := current_setting('test.dp')::uuid;
begin
  perform public.contester_resultat(r, 'Hier plutôt');
  perform public.contester_performance(p, 'Pas la photo');
  if (select conteste_par from public.resultats where id = r) is distinct from auth.uid() or (select conteste_par from public.performances where id = p) is distinct from auth.uid()
  then raise exception 'ÉCHEC conteste_par'; end if;
  begin perform public.dater_performance(p, now() - interval '3 days'); raise exception 'ÉCHEC date_par_autrui'; exception when raise_exception then
    if sqlerrm <> 'date_refusee' then raise; end if; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true); end $$;
do $$ begin
  begin perform public.dater_performance(current_setting('test.dp')::uuid, now()); raise exception 'ÉCHEC date_etranger'; exception when raise_exception then
    if sqlerrm <> 'date_refusee' then raise; end if; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare r uuid := current_setting('test.dr')::uuid; p uuid := current_setting('test.dp')::uuid; c jsonb := current_setting('test.dc')::jsonb;
begin
  perform public.corriger_resultat(r, c, null, now() - interval '3 days');
  if not exists (select 1 from public.resultats where id = r and joue_le = now() - interval '3 days' and statut = 'en_attente' and conteste_par is null) then raise exception 'ÉCHEC date_match'; end if;
  perform public.corriger_resultat(r, c);
  if (select joue_le from public.resultats where id = r) <> now() - interval '3 days' then raise exception 'ÉCHEC date_match_gardee'; end if;
  perform public.corriger_resultat(r, c, null, now() + interval '3 days');
  if (select joue_le from public.resultats where id = r) > now() then raise exception 'ÉCHEC date_match_future'; end if;
  perform public.dater_performance(p, now() - interval '5 days');
  if not exists (select 1 from public.performances where id = p and realise_le = now() - interval '5 days' and statut = 'conteste' and conteste_par is not null) then raise exception 'ÉCHEC date_marque'; end if;
  if not exists (select 1 from public.change_log where apres ->> 'performance_id' = p::text and par = auth.uid()) then raise exception 'ÉCHEC date_journal'; end if;
end $$;

-- ===== 25 : garder pour soi une marque refusée (celle du bloc 24, refusée par d2) =====
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true); end $$;
do $$ begin
  if not exists (select 1 from public.performances where id = current_setting('test.dp')::uuid) then raise exception 'ÉCHEC refus_visible'; end if;
  begin perform public.garder_pour_moi(current_setting('test.dp')::uuid); raise exception 'ÉCHEC garder_autrui'; exception when raise_exception then
    if sqlerrm <> 'garder_refuse' then raise; end if; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare p uuid;
begin
  insert into storage.objects (bucket_id, name, owner_id) values ('preuves', current_setting('test.dg') || '/garde.jpg', '00000000-0000-0000-0000-0000000000e1');
  reset role;
  update public.performances set preuve_chemin = current_setting('test.dg') || '/garde.jpg' where id = current_setting('test.dp')::uuid;
  set local role authenticated;
  perform public.garder_pour_moi(current_setting('test.dp')::uuid);
  if not exists (select 1 from public.performances where id = current_setting('test.dp')::uuid and perso) then raise exception 'ÉCHEC garder_perso'; end if;
  select public.saisir_performance(groupe_id, discipline_id, joueur_id, 95) into p from public.performances where id = current_setting('test.dp')::uuid;
  begin perform public.garder_pour_moi(p); raise exception 'ÉCHEC garder_pas_refusee'; exception when raise_exception then
    if sqlerrm <> 'garder_refuse' then raise; end if; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true); end $$;
do $$ begin
  if exists (select 1 from public.performances where id = current_setting('test.dp')::uuid) then raise exception 'ÉCHEC garder_cachee'; end if;
  if exists (select 1 from storage.objects where name = current_setting('test.dg') || '/garde.jpg') then raise exception 'ÉCHEC garder_photo'; end if;
end $$;

-- ===== 26 : un pari entre quelques personnes =====
reset role;
do $$
declare g uuid := current_setting('test.dg')::uuid; c uuid; i uuid;
begin
  insert into auth.users (id, email, aud, role) values ('00000000-0000-0000-0000-0000000000e3', 'd3@test.invalid', 'authenticated', 'authenticated');
  insert into public.membres (groupe_id, user_id, role, statut) values (g, '00000000-0000-0000-0000-0000000000e3', 'membre', 'actif') on conflict do nothing;
  insert into public.joueurs (groupe_id, user_id, nom) select g, '00000000-0000-0000-0000-0000000000e3', 'Témoin'
    where not exists (select 1 from public.joueurs where groupe_id = g and user_id = '00000000-0000-0000-0000-0000000000e3');
  insert into public.joueurs (groupe_id, nom, invite) values (g, 'Sans compte', true) returning id into i;
  perform set_config('test.di', i::text, true);
  insert into public.abonnements_push (endpoint, user_id, p256dh, auth) select 'https://push.exemple.invalid/' || u, u, 'x', 'x' from unnest(array['00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000e3']::uuid[]) u;
  perform set_config('test.d2', (select id::text from public.joueurs where groupe_id = g and user_id = '00000000-0000-0000-0000-0000000000e2'), true);
end $$;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.dg')::uuid; d2 uuid := current_setting('test.d2')::uuid; i uuid := current_setting('test.di')::uuid; x uuid;
begin
  x := public.creer_pari(g, 'Entre nous ?', array['Oui', 'Non'], now() + interval '1 day', null, array[d2], jsonb_build_object(public.mon_joueur(g), 1));
  perform set_config('test.dx', x::text, true);
  if (select cardinality(entre) from public.paris where id = x) <> 2 or (select count(*) from public.mises where pari_id = x) <> 1 then raise exception 'ÉCHEC pari_entre'; end if;
  begin perform public.creer_pari(g, 'Forcé ?', array['Oui', 'Non'], now() + interval '1 day', null, array[d2], jsonb_build_object(d2, 1)); raise exception 'ÉCHEC mise_autrui'; exception when raise_exception then
    if sqlerrm <> 'mise_refusee' then raise; end if; end;
  begin perform public.creer_pari(g, 'Sans compte hors pari ?', array['Oui', 'Non'], now() + interval '1 day', null, array[d2], jsonb_build_object(i, 1)); raise exception 'ÉCHEC mise_hors_pari'; exception when raise_exception then
    if sqlerrm <> 'mise_refusee' then raise; end if; end;
  begin perform public.creer_pari(g, 'Tout seul ?', array['Oui', 'Non'], now() + interval '1 day', null, array[public.mon_joueur(g)]); raise exception 'ÉCHEC pari_solo'; exception when raise_exception then
    if sqlerrm <> 'pari_avec_qui' then raise; end if; end;
  begin perform public.creer_pari(g, 'Un inconnu ?', array['Oui', 'Non'], now() + interval '1 day', null, array[gen_random_uuid()]); raise exception 'ÉCHEC pari_inconnu'; exception when raise_exception then
    if sqlerrm <> 'pari_avec_qui' then raise; end if; end;
  x := public.creer_pari(p_groupe => g, p_question => 'Depuis 2021 ?', p_options => array['Oui', 'Non'], p_ferme_le => now() + interval '5 years', p_debut => current_date - 2000);
  if (select debut from public.paris where id = x) is distinct from current_date - 2000 then raise exception 'ÉCHEC pari_debut'; end if;
  perform public.annuler_pari(x);
  begin perform public.creer_pari(p_groupe => g, p_question => 'Pas encore ?', p_options => array['Oui', 'Non'], p_ferme_le => now() + interval '5 years', p_debut => current_date + 3); raise exception 'ÉCHEC pari_debut_futur'; exception when raise_exception then
    if sqlerrm <> 'debut_invalide' then raise; end if; end;
  -- Contre un pote sans compte : sa réponse est notée, le résultat compte tout de suite, et il doit le gage.
  x := public.creer_pari(g, 'Contre lui ?', array['Oui', 'Non'], now() + interval '1 day', 'Un maillot', array[i], jsonb_build_object(public.mon_joueur(g), 1, i, 2));
  perform public.resoudre_pari(x, 1);
  if (select statut from public.paris where id = x) <> 'resolu' or not exists (select 1 from public.v_gages where source_id = x and joueur_id = i) then raise exception 'ÉCHEC pari_sans_compte'; end if;
  begin perform public.comptes_pari(g, null); raise exception 'ÉCHEC comptes_pari_appelable'; exception when insufficient_privilege then null; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e3","role":"authenticated"}', true); end $$;
do $$
declare x uuid := current_setting('test.dx')::uuid;
begin
  if not exists (select 1 from public.paris where id = x) then raise exception 'ÉCHEC pari_entre_visible'; end if;
  if (public.mes_actions(current_setting('test.dg')::uuid) ->> 'paris')::int <> 0 then raise exception 'ÉCHEC pari_entre_pastille'; end if;
  begin perform public.miser(x, 1); raise exception 'ÉCHEC temoin_mise'; exception when raise_exception then if sqlerrm <> 'pari_entre_eux' then raise; end if; end;
  begin perform public.resoudre_pari(x, 1); raise exception 'ÉCHEC temoin_tranche'; exception when raise_exception then if sqlerrm <> 'pari_entre_eux' then raise; end if; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true); end $$;
do $$ begin
  if (public.mes_actions(current_setting('test.dg')::uuid) ->> 'paris')::int <> 1 then raise exception 'ÉCHEC pari_entre_attendu'; end if;
  perform public.miser(current_setting('test.dx')::uuid, 2);
  perform public.resoudre_pari(current_setting('test.dx')::uuid, 2);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e3","role":"authenticated"}', true); end $$;
do $$ begin
  begin perform public.confirmer_pari(current_setting('test.dx')::uuid); raise exception 'ÉCHEC temoin_confirme'; exception when raise_exception then if sqlerrm <> 'confirmation_pari_refusee' then raise; end if; end;
  begin perform public.contester_pari(current_setting('test.dx')::uuid); raise exception 'ÉCHEC temoin_conteste'; exception when raise_exception then if sqlerrm <> 'confirmation_pari_refusee' then raise; end if; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$ begin perform public.confirmer_pari(current_setting('test.dx')::uuid); end $$;
reset role;
do $$ begin
  if exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-0000000000e3' and texte = 'Entre nous ?')
     or not exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-0000000000e2' and titre = 'Nouveau pari' and texte = 'Entre nous ?') then raise exception 'ÉCHEC pari_entre_notifie'; end if;
end $$;

-- ===== 27 : olympiades =====
-- M monte une olympiade avec Léo et Ana, sans compte ; E rejoint le groupe ; P reste dehors.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid; d uuid; m uuid; l uuid; a uuid; o uuid; e1 uuid; e2 uuid; e3 uuid; r uuid; r2 uuid; pa uuid; q text; eq jsonb; duo jsonb; j date := current_date;
begin
  g := public.creer_groupe('Olympiades');
  perform public.ajouter_potes(g, array['Léo', 'Ana']);
  select id into m from public.joueurs where groupe_id = g and user_id = auth.uid();
  select id into l from public.joueurs where groupe_id = g and nom = 'Léo'; select id into a from public.joueurs where groupe_id = g and nom = 'Ana';
  insert into public.disciplines (groupe_id, nom) values (g, 'Kubb') returning id into d;
  eq := jsonb_build_array(jsonb_build_object('nom', 'Rouges', 'joueurs', jsonb_build_array(m, a)), jsonb_build_object('nom', 'Bleus', 'joueurs', jsonb_build_array(l)));
  foreach q in array array[
    format('select public.enregistrer_olympiade(%L, null, ''Narbonne'', %L, %L, %L, ''[]'')', g, j, j - 1, array[m, l]),
    format('select public.enregistrer_olympiade(%L, null, ''Narbonne'', %L, %L, %L, ''[]'')', g, j, j, array[m]),
    format('select public.enregistrer_olympiade(%L, null, ''Narbonne'', %L, %L, %L, ''[]'')', g, j, j, array[m, m]),
    format('select public.enregistrer_olympiade(%L, null, ''Narbonne'', %L, %L, %L, ''[]'')', g, j, j, array[m, gen_random_uuid()]),
    format('select public.enregistrer_olympiade(%L, null, ''Narbonne'', %L, %L, %L, %L)', g, j, j, array[m, l], eq),
    format('select public.enregistrer_olympiade(%L, null, ''Narbonne'', %L, %L, %L, %L)', g, j, j, array[m, l], jsonb_build_array(eq -> 0, eq -> 0))] loop
    begin
      execute q;
      raise exception 'ÉCHEC olympiade_invalide : %', q;
    exception when raise_exception then if sqlerrm not in ('olympiade_invalide', 'olympiade_dates') then raise; end if; end;
  end loop;
  o := public.enregistrer_olympiade(g, null, ' Narbonne ', j, j + 2, array[m, l], '[]');
  begin
    perform public.enregistrer_epreuve(o, null, 'Kubb', null, d, 'equipes', false);
    raise exception 'ÉCHEC epreuve_sans_equipes';
  exception when raise_exception then if sqlerrm <> 'epreuve_invalide' then raise; end if; end;
  perform public.enregistrer_olympiade(g, o, 'Narbonne', j, j + 2, array[m, l, a], eq);

  -- Le programme change à tout moment : ajouter, déplacer, enlever.
  e1 := public.enregistrer_epreuve(o, null, 'Kubb', null, d, 'equipes', false);
  e2 := public.enregistrer_epreuve(o, null, ' Goûts ', '  les yeux bandés ', null, 'seul', true);
  e3 := public.enregistrer_epreuve(o, null, 'En trop', null, null, 'melange', false);
  perform public.deplacer_epreuve(e2, -1);
  perform public.deplacer_epreuve(e2, -1);
  if (select array_agg(id order by ordre) from public.epreuves where olympiade_id = o) <> array[e2, e1, e3] then raise exception 'ÉCHEC epreuve_deplacee'; end if;
  perform public.retirer_epreuve(e3);
  if (select note from public.epreuves where id = e2) <> 'les yeux bandés' then raise exception 'ÉCHEC epreuve_note'; end if;

  -- Épreuve inventée : le classement se refait et s'efface ; aucun match.
  duo := jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(m), 'rang', 2), jsonb_build_object('joueurs', jsonb_build_array(l), 'rang', 1));
  foreach q in array array[
    format('select public.noter_epreuve(%L, %L)', e2, jsonb_build_array(duo -> 0)), format('select public.noter_epreuve(%L, %L)', e2, jsonb_build_array(duo -> 1, duo -> 1)),
    format('select public.noter_epreuve(%L, %L)', e2, jsonb_build_array(duo -> 0, duo -> 0)),
    format('select public.noter_epreuve(%L, %L)', e2, jsonb_build_array(duo -> 1, jsonb_build_object('joueurs', jsonb_build_array(gen_random_uuid()), 'rang', 2)))] loop
    begin
      execute q;
      raise exception 'ÉCHEC epreuve_classement : %', q;
    exception when raise_exception then if sqlerrm not in ('nombre_de_camps', 'joueur_en_double', 'rang_invalide', 'joueur_hors_groupe') then raise; end if; end;
  end loop;
  perform public.noter_epreuve(e2, duo);
  if (select jsonb_array_length(classement) from public.epreuves where id = e2) <> 2 or exists (select 1 from public.resultats where groupe_id = g) then raise exception 'ÉCHEC epreuve_inventee'; end if;
  begin
    perform public.enregistrer_epreuve(o, e2, 'Goûts', null, d, 'seul', true);
    raise exception 'ÉCHEC epreuve_change_de_jeu';
  exception when raise_exception then if sqlerrm <> 'epreuve_notee' then raise; end if; end;

  -- Épreuve sur un jeu : un vrai match, une seule fois, sauf s'il est effacé ; comptée en direct, elle prend sa place.
  r := public.noter_epreuve(e1, duo);
  if (select resultat_id from public.epreuves where id = e1) is distinct from r or not exists (select 1 from public.elo_variations where resultat_id = r) then raise exception 'ÉCHEC epreuve_match'; end if;
  begin
    perform public.noter_epreuve(e1, duo);
    raise exception 'ÉCHEC epreuve_deux_fois';
  exception when raise_exception then if sqlerrm <> 'epreuve_notee' then raise; end if; end;
  pa := public.ouvrir_partie(g, jsonb_build_object('coups', jsonb_build_array(), 'epreuve', jsonb_build_object('id', e1)));
  r2 := public.conclure_partie(pa, d, duo);
  if r2 is null or (select resultat_id from public.epreuves where id = e1) <> r then raise exception 'ÉCHEC epreuve_deja_prise'; end if;
  perform public.annuler_resultat(r);
  pa := public.ouvrir_partie(g, jsonb_build_object('coups', jsonb_build_array(), 'epreuve', jsonb_build_object('id', e1)));
  r2 := public.conclure_partie(pa, d, duo);
  if (select resultat_id from public.epreuves where id = e1) <> r2 then raise exception 'ÉCHEC epreuve_en_direct'; end if;
  begin
    update public.olympiades set nom = 'Pirate' where id = o;
    raise exception 'ÉCHEC olympiade_directe';
  exception when insufficient_privilege then null; end;
  begin
    perform public.lier_epreuve(r2, e1);
    raise exception 'ÉCHEC lier_direct';
  exception when insufficient_privilege then null; end;
  if jsonb_array_length(jsonb_path_query_first(public.exporter_mes_donnees(), '$.groupes[*] ? (@.groupe.nom == "Olympiades").olympiades[0].epreuves')) <> 2 then raise exception 'ÉCHEC export_olympiade'; end if;

  -- Neuf camps : accepté depuis ce fichier.
  perform public.ajouter_potes(g, array['P1', 'P2', 'P3', 'P4', 'P5', 'P6']);
  perform public.saisir_resultat(g, d, (select jsonb_agg(jsonb_build_object('joueurs', jsonb_build_array(x.id), 'rang', x.n)) from (select id, row_number() over (order by nom) as n from public.joueurs where groupe_id = g) x));
  perform set_config('test.og', g::text, true); perform set_config('test.oo', o::text, true); perform set_config('test.oe', e2::text, true); perform set_config('test.om', m::text, true);
  perform set_config('test.oc', public.creer_invitation(g), true);
end $$;
-- E, membre : il note et change le programme, mais n'efface pas l'olympiade d'un autre ; inscrit, il ne change plus de profil.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.og')::uuid; o uuid := current_setting('test.oo')::uuid; e uuid;
begin
  perform public.rejoindre_groupe(current_setting('test.oc'));
  e := public.mon_joueur(g);
  perform public.noter_epreuve(current_setting('test.oe')::uuid, null);
  if (select classement from public.epreuves where id = current_setting('test.oe')::uuid) is not null then raise exception 'ÉCHEC epreuve_effacee'; end if;
  perform public.clore_olympiade(o, true);
  if (select close_le from public.olympiades where id = o) is null then raise exception 'ÉCHEC olympiade_close'; end if;
  perform public.clore_olympiade(o, false);
  begin
    perform public.supprimer_olympiade(o);
    raise exception 'ÉCHEC olympiade_d_un_autre';
  exception when raise_exception then if sqlerrm <> 'olympiade_refusee' then raise; end if; end;
  o := public.enregistrer_olympiade(g, null, 'Dimanche', current_date, current_date, array[e, current_setting('test.om')::uuid], '[]');
  begin
    perform public.reprendre_pote((select id from public.joueurs where groupe_id = g and nom = 'P1'));
    raise exception 'ÉCHEC profil_en_olympiade';
  exception when raise_exception then if sqlerrm <> 'deja_joue' then raise; end if; end;
  perform public.supprimer_olympiade(o);
end $$;
-- P, étranger : rien.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare q text; g text := current_setting('test.og'); o text := current_setting('test.oo'); e text := current_setting('test.oe');
begin
  if exists (select 1 from public.olympiades where groupe_id = g::uuid) or exists (select 1 from public.epreuves where groupe_id = g::uuid) then raise exception 'ÉCHEC etranger_olympiade'; end if;
  foreach q in array array[
    format('select public.enregistrer_olympiade(%L, null, ''Pirate'', current_date, current_date, ''{}'', ''[]'')', g), format('select public.enregistrer_olympiade(%L, %L, ''Pirate'', current_date, current_date, ''{}'', ''[]'')', g, o),
    format('select public.clore_olympiade(%L, true)', o), format('select public.supprimer_olympiade(%L)', o), format('select public.enregistrer_epreuve(%L, null, ''Pirate'', null, null, ''seul'', false)', o),
    format('select public.deplacer_epreuve(%L, 1)', e), format('select public.retirer_epreuve(%L)', e), format('select public.noter_epreuve(%L, null)', e)] loop
    begin
      execute q;
      raise exception 'ÉCHEC etranger_olympiade : %', q;
    exception when raise_exception then if sqlerrm not in ('pas_membre', 'olympiade_refusee', 'epreuve_disparue') then raise; end if; end;
  end loop;
end $$;
-- Groupe archivé : on lit, on ne change plus rien ; l'auteur peut quand même supprimer son compte.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
begin
  perform public.archiver_groupe(current_setting('test.og')::uuid, true);
  begin
    perform public.noter_epreuve(current_setting('test.oe')::uuid, null);
    raise exception 'ÉCHEC olympiade_archivee';
  exception when raise_exception then if sqlerrm <> 'groupe_archive' then raise; end if; end;
end $$;
reset role;
do $$ begin
  update public.olympiades set cree_par = null where id = current_setting('test.oo')::uuid;
end $$;

-- ===== 28 : concours avec un animateur =====
-- E rejoint le groupe de M. M anime ; E joue avec un compte, Léo et Ana sans compte ; P reste dehors.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid := public.creer_groupe('Concours');
begin
  perform public.ajouter_potes(g, array['Léo', 'Ana']);
  perform set_config('test.og', g::text, true); perform set_config('test.oc', public.creer_invitation(g), true);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$ begin perform public.rejoindre_groupe(current_setting('test.oc')); end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.og')::uuid; o uuid; d uuid; m uuid; l uuid; a uuid; e uuid; c uuid; ep uuid; q text; duo jsonb; x jsonb;
begin
  m := public.mon_joueur(g);
  o := public.enregistrer_olympiade(g, null, 'Week-end', current_date, current_date, (select array_agg(id) from public.joueurs where groupe_id = g), '[]');
  select id into l from public.joueurs where groupe_id = g and nom = 'Léo'; select id into a from public.joueurs where groupe_id = g and nom = 'Ana';
  select id into e from public.joueurs where groupe_id = g and user_id = '00000000-0000-0000-0000-0000000000e1';
  insert into public.disciplines (groupe_id, nom) values (g, 'Goûts') returning id into d;
  duo := jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(e)), jsonb_build_object('nom', ' Duo ', 'joueurs', jsonb_build_array(l, a)));
  foreach q in array array[
    format('select public.enregistrer_concours(%L, null, %L, null, ''Goûts'', true, %L)', g, d, jsonb_build_array(duo -> 0)),
    format('select public.enregistrer_concours(%L, null, %L, null, ''Goûts'', true, %L)', g, d, jsonb_build_array(duo -> 0, duo -> 0)),
    format('select public.enregistrer_concours(%L, null, %L, null, ''Goûts'', true, %L)', g, d, jsonb_build_array(duo -> 0, jsonb_build_object('joueurs', jsonb_build_array(m)))),
    format('select public.enregistrer_concours(%L, null, %L, null, ''Goûts'', true, %L)', g, d, jsonb_build_array(duo -> 0, jsonb_build_object('joueurs', jsonb_build_array(gen_random_uuid())))),
    format('select public.enregistrer_concours(%L, null, %L, null, ''Goûts'', true, %L)', g, gen_random_uuid(), duo)] loop
    begin
      execute q;
      raise exception 'ÉCHEC concours_invalide : %', q;
    exception when raise_exception then if sqlerrm not in ('nombre_de_camps', 'joueur_en_double', 'concours_animateur_joue', 'joueur_hors_groupe', 'discipline_invalide') then raise; end if; end;
  end loop;
  c := public.enregistrer_concours(g, null, d, null, ' Goûts du 31 ', true, duo);
  perform public.ajouter_questions(c, '[{"reponse":"Cannelle"},{"texte":"Et celui-ci ?","reponse":"Cumin","points":3},{"texte":"En trop"}]');
  x := public.lire_concours(c);
  if x #>> '{questions,0,reponse}' <> 'Cannelle' or x ->> 'anime' <> 'true' or x #>> '{camps,1,nom}' <> 'Duo' or jsonb_array_length(x -> 'questions') <> 3 then raise exception 'ÉCHEC concours_prepare'; end if;
  perform public.retirer_question((x #>> '{questions,2,id}')::uuid);
  perform public.deplacer_question((x #>> '{questions,1,id}')::uuid, -1);
  if public.lire_concours(c) #>> '{questions,0,reponse}' <> 'Cumin' then raise exception 'ÉCHEC question_deplacee'; end if;
  perform public.deplacer_question((x #>> '{questions,1,id}')::uuid, 1);
  -- Personne ne lit les questions ni les réponses en direct, pas même l'animateur.
  foreach q in array array['select 1 from public.concours_questions', 'select 1 from public.concours_reponses', 'update public.concours set nom = ''Pirate''', 'insert into public.concours_camps (concours_id, groupe_id, joueurs, ordre) select null, null, null, 1'] loop
    begin
      execute q;
      raise exception 'ÉCHEC concours_direct : %', q;
    exception when insufficient_privilege then null; end;
  end loop;
  ep := public.enregistrer_epreuve(o, null, 'Quiz du soir', null, null, 'seul', false);
  perform set_config('test.cc', c::text, true); perform set_config('test.cd', d::text, true); perform set_config('test.ce', ep::text, true);
  perform set_config('test.c1', x #>> '{questions,0,id}', true); perform set_config('test.c2', x #>> '{questions,1,id}', true);
  perform set_config('test.ke', x #>> '{camps,0,id}', true); perform set_config('test.kl', x #>> '{camps,1,id}', true);
end $$;
-- E avant l'ouverture : rien à voir, rien à répondre, rien à animer.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare c text := current_setting('test.cc'); q1 text := current_setting('test.c1'); x jsonb; q text;
begin
  x := public.lire_concours(c::uuid);
  if x::text like '%Cannelle%' or x::text like '%celui-ci%' or jsonb_array_length(x -> 'questions') <> 2 or x ->> 'anime' <> 'false' then raise exception 'ÉCHEC concours_secret'; end if;
  begin
    perform public.repondre(q1::uuid, current_setting('test.ke')::uuid, 'Trop tôt');
    raise exception 'ÉCHEC reponse_avant';
  exception when raise_exception then if sqlerrm <> 'question_fermee' then raise; end if; end;
  foreach q in array array[
    format('select public.enregistrer_concours(%L, %L, null, null, ''Pirate'', true, ''[]'')', current_setting('test.og'), c), format('select public.ajouter_questions(%L, ''[{}]'')', c), format('select public.changer_question(%L, null, ''Pirate'', 1)', q1),
    format('select public.deplacer_question(%L, 1)', q1), format('select public.retirer_question(%L)', q1), format('select public.passer_questions(%L, array[%L]::uuid[], ''ouverte'')', c, q1),
    format('select public.noter_reponses(%L, ''{}'')', q1), format('select public.terminer_concours(%L)', c), format('select public.supprimer_concours(%L)', c)] loop
    begin
      execute q;
      raise exception 'ÉCHEC concours_anime_par_un_joueur : %', q;
    exception when raise_exception then if sqlerrm <> 'concours_animateur' then raise; end if; end;
  end loop;
end $$;
-- M ouvre la première question et répond pour Léo et Ana.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.passer_questions(current_setting('test.cc')::uuid, array[current_setting('test.c1')]::uuid[], 'ouverte');
  perform public.repondre(current_setting('test.c1')::uuid, current_setting('test.kl')::uuid, 'Muscade');
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare x jsonb;
begin
  perform public.repondre(current_setting('test.c1')::uuid, current_setting('test.ke')::uuid, ' Canelle ');
  x := public.lire_concours(current_setting('test.cc')::uuid);
  if x::text like '%Cannelle%' or x::text like '%Muscade%' or x #>> '{questions,0,reponses,0,texte}' <> 'Canelle' or jsonb_array_length(x #> '{questions,0,recus}') <> 2 then raise exception 'ÉCHEC reponse_des_autres'; end if;
  -- Un camp sans compte : n'importe quel membre écrit pour lui.
  perform public.repondre(current_setting('test.c1')::uuid, current_setting('test.kl')::uuid, 'Muscade moulue');
end $$;
-- M corrige : l'animateur voit tout ; les joueurs ne voient les points qu'une fois révélés.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare c uuid := current_setting('test.cc')::uuid; q1 uuid := current_setting('test.c1')::uuid;
begin
  if public.lire_concours(c)::text not like '%Canelle%' then raise exception 'ÉCHEC animateur_aveugle'; end if;
  perform public.passer_questions(c, array[q1], 'fermee');
  begin
    perform public.noter_reponses(q1, jsonb_build_object(current_setting('test.ke'), 9));
    raise exception 'ÉCHEC trop_de_points';
  exception when raise_exception then if sqlerrm <> 'question_invalide' then raise; end if; end;
  perform public.noter_reponses(q1, jsonb_build_object(current_setting('test.ke'), 2, current_setting('test.kl'), 0));
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare x jsonb := public.lire_concours(current_setting('test.cc')::uuid);
begin
  if x #>> '{questions,0,reponses,0,points}' is not null or x #>> '{camps,0,total}' <> '0' then raise exception 'ÉCHEC points_avant_l_heure'; end if;
  begin
    perform public.repondre(current_setting('test.c1')::uuid, current_setting('test.ke')::uuid, 'Cannelle');
    raise exception 'ÉCHEC reponse_apres';
  exception when raise_exception then if sqlerrm <> 'question_fermee' then raise; end if; end;
end $$;
-- M révèle, donne des points à voix haute sur la deuxième, et termine : un match confirmé tout de suite.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare c uuid := current_setting('test.cc')::uuid; r uuid; c2 uuid; x jsonb; g uuid := current_setting('test.og')::uuid;
begin
  perform public.passer_questions(c, array[current_setting('test.c1')]::uuid[], 'revelee');
  begin
    perform public.passer_questions(c, array[current_setting('test.c1')]::uuid[], 'ouverte');
    raise exception 'ÉCHEC question_rouverte';
  exception when raise_exception then if sqlerrm <> 'question_invalide' then raise; end if; end;
  perform public.passer_questions(c, array[current_setting('test.c2')]::uuid[], 'ouverte');
  perform public.noter_reponses(current_setting('test.c2')::uuid, jsonb_build_object(current_setting('test.kl'), 3));
  r := public.terminer_concours(c);
  if (select statut from public.resultats where id = r) <> 'confirme' or not exists (select 1 from public.elo_variations where resultat_id = r)
     or (select array_agg(rang::text || ':' || score order by rang) from public.camps where resultat_id = r) <> array['1:3', '2:2'] then raise exception 'ÉCHEC concours_fini'; end if;
  begin
    perform public.changer_question(current_setting('test.c1')::uuid, null, 'Pirate', 1);
    raise exception 'ÉCHEC concours_rouvert';
  exception when raise_exception then if sqlerrm <> 'concours_fini' then raise; end if; end;
  begin
    perform public.mon_concours(c);
    raise exception 'ÉCHEC mon_concours_direct';
  exception when insufficient_privilege then null; end;
  if public.exporter_mes_donnees()::text not like '%Cannelle%' then raise exception 'ÉCHEC export_concours'; end if;

  -- Dans une olympiade : une épreuve inventée reçoit son classement.
  c2 := public.enregistrer_concours(g, null, null, current_setting('test.ce')::uuid, 'Quiz du soir', true, (select jsonb_agg(jsonb_build_object('joueurs', jsonb_build_array(id))) from public.joueurs where groupe_id = g and nom in ('Léo', 'Ana')));
  begin
    perform public.terminer_concours(c2);
    raise exception 'ÉCHEC concours_sans_question';
  exception when raise_exception then if sqlerrm <> 'concours_vide' then raise; end if; end;
  perform public.ajouter_questions(c2, '[{}]');
  if public.terminer_concours(c2) is not null or (select jsonb_array_length(classement) from public.epreuves where id = current_setting('test.ce')::uuid) <> 2
     or (select animateur from public.epreuves where id = current_setting('test.ce')::uuid) is distinct from public.mon_joueur(g) then raise exception 'ÉCHEC concours_epreuve'; end if;
  begin
    perform public.enregistrer_epreuve((select olympiade_id from public.epreuves where id = current_setting('test.ce')::uuid), null, 'Rallye', null, null, 'seul', false, gen_random_uuid());
    raise exception 'ÉCHEC animateur_d_ailleurs';
  exception when raise_exception then if sqlerrm <> 'joueur_hors_groupe' then raise; end if; end;
  perform public.supprimer_concours(c2);
  if (select classement from public.epreuves where id = current_setting('test.ce')::uuid) is null then raise exception 'ÉCHEC concours_efface_epreuve'; end if;

  -- Simple activité, à voix haute : personne n'écrit, aucun match.
  c2 := public.enregistrer_concours(g, null, null, null, 'Karaoké', false, (select jsonb_agg(jsonb_build_object('joueurs', jsonb_build_array(id))) from public.joueurs where groupe_id = g and nom in ('Léo', 'Ana')));
  perform public.ajouter_questions(c2, '[{"points":10}]');
  x := public.lire_concours(c2);
  perform public.passer_questions(c2, array[x #>> '{questions,0,id}']::uuid[], 'ouverte');
  begin
    perform public.repondre((x #>> '{questions,0,id}')::uuid, (x #>> '{camps,0,id}')::uuid, 'La la la');
    raise exception 'ÉCHEC reponse_ecrite';
  exception when raise_exception then if sqlerrm <> 'question_fermee' then raise; end if; end;
  perform public.noter_reponses((x #>> '{questions,0,id}')::uuid, jsonb_build_object(x #>> '{camps,0,id}', 7));
  if public.terminer_concours(c2) is not null or public.lire_concours(c2) #>> '{camps,0,total}' <> '7' then raise exception 'ÉCHEC activite'; end if;
end $$;
-- E à la fin : tout est révélé, mais son export ne contient que ses réponses.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare x jsonb := public.lire_concours(current_setting('test.cc')::uuid); y text := public.mes_concours(current_setting('test.og')::uuid)::text;
begin
  if x::text not like '%Cannelle%' or x #>> '{camps,1,total}' <> '3' then raise exception 'ÉCHEC concours_revele'; end if;
  if y not like '%Canelle%' or y like '%Cannelle%' then raise exception 'ÉCHEC export_reponses'; end if;
end $$;
-- P, étranger : rien.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare q text; c text := current_setting('test.cc'); q1 text := current_setting('test.c1');
begin
  if exists (select 1 from public.concours where id = c::uuid) or exists (select 1 from public.concours_camps where concours_id = c::uuid) or public.mes_concours(current_setting('test.og')::uuid) <> '[]' then raise exception 'ÉCHEC etranger_concours'; end if;
  foreach q in array array[
    format('select public.lire_concours(%L)', c), format('select public.repondre(%L, %L, ''x'')', q1, current_setting('test.kl')), format('select public.supprimer_concours(%L)', c), format('select public.terminer_concours(%L)', c),
    format('select public.noter_reponses(%L, ''{}'')', q1), format('select public.enregistrer_concours(%L, null, %L, null, ''Pirate'', true, ''[]'')', current_setting('test.og'), current_setting('test.cd'))] loop
    begin
      execute q;
      raise exception 'ÉCHEC etranger_concours : %', q;
    exception when raise_exception then if sqlerrm not in ('pas_membre', 'concours_disparu') then raise; end if; end;
  end loop;
end $$;

-- ===== 29 : pronos foot =====
-- M lance une saison avec E (compte) et Léo (sans compte) ; P reste dehors. Groupe « Concours » du bloc 28.
reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.og')::uuid; m uuid := public.mon_joueur(current_setting('test.og')::uuid); l uuid; e uuid; s uuid; x jsonb; q text; ch jsonb; p1 text;
  eq text[] := array['A','B','C','D','E','F','G','H','I','J','K','L','M','N']; vide text[] := array['A','','','','','','','']; bas text[] := array['','','','']; vi jsonb := '[{"texte":"Oui","bonus":4},{"texte":" Plat ","bonus":2},{},{},{},{"texte":"Non","bonus":1}]';
begin
  select id into l from public.joueurs where groupe_id = g and nom = 'Léo';
  select id into e from public.joueurs where groupe_id = g and user_id = '00000000-0000-0000-0000-0000000000e1';
  ch := jsonb_build_array(jsonb_build_object('nom', 'Ligue', 'equipes', eq), jsonb_build_object('nom', 'Coupe', 'equipes', eq));
  foreach q in array array[
    format('select public.enregistrer_saison_pronos(%L, null, ''27/28'', %L, now() - interval ''1 hour'', %L)', g, array[m, l], ch),
    format('select public.enregistrer_saison_pronos(%L, null, ''27/28'', %L, now() + interval ''1 hour'', %L)', g, array[m, gen_random_uuid()], ch),
    format('select public.enregistrer_saison_pronos(%L, null, ''27/28'', %L, now() + interval ''1 hour'', %L)', g, array[m, l], '[{"nom":"Ligue","equipes":["A","B"]}]')] loop
    begin
      execute q;
      raise exception 'ÉCHEC pronos_creation : %', q;
    exception when raise_exception then if sqlerrm not in ('pronos_date', 'joueur_hors_groupe', 'pronos_equipes') then raise; end if; end;
  end loop;
  s := public.enregistrer_saison_pronos(g, null, ' 27/28 ', array[m, l, e], now() + interval '12 hours', ch);
  x := public.lire_pronos(s);
  p1 := x #>> '{championnats,0,id}';
  perform set_config('test.ps', s::text, true); perform set_config('test.p1', p1, true); perform set_config('test.p2', x #>> '{championnats,1,id}', true);
  perform set_config('test.pm', m::text, true); perform set_config('test.pl', l::text, true); perform set_config('test.pe', e::text, true);
  -- Mon prono, puis celui de Léo ; celui de E reste interdit.
  perform public.enregistrer_prono(p1::uuid, m, array['A','C','B','','F','','',''], array['','','','N'], vi, array['Buteur','','','Coach']);
  perform public.enregistrer_prono(p1::uuid, l, array['B','A','','','','','',''], bas, '[{},{},{},{},{},{}]', bas);
  foreach q in array array[
    format('select public.enregistrer_prono(%L, %L, %L, %L, %L, %L)', p1, e, vide, bas, vi, bas),
    format('select public.enregistrer_prono(%L, %L, %L, %L, %L, %L)', p1, m, array['A','A','','','','','',''], bas, vi, bas),
    format('select public.enregistrer_prono(%L, %L, %L, %L, %L, %L)', p1, m, array['Z','','','','','','',''], bas, vi, bas),
    format('select public.enregistrer_prono(%L, %L, %L, %L, %L, %L)', p1, m, vide, bas, '[{"texte":"a","bonus":4},{"texte":"b","bonus":4},{},{},{},{}]', bas),
    format('select public.noter_championnat(%L, %L)', p1, eq),
    format('select public.finir_pronos(%L, true)', s)] loop
    begin
      execute q;
      raise exception 'ÉCHEC pronos_invalides : %', q;
    exception when raise_exception then if sqlerrm not in ('prono_pour_un_autre', 'pronos_invalides', 'pronos_bonus', 'pronos_ouverts') then raise; end if; end;
  end loop;
  foreach q in array array['select 1 from public.pronos', 'update public.pronos_saisons set nom = ''Pirate''', 'select public.rappeler_pronos()', format('select public.classement_pronos(%L)', s)] loop
    begin
      execute q;
      raise exception 'ÉCHEC pronos_direct : %', q;
    exception when insufficient_privilege then null; end;
  end loop;
end $$;
-- E : ne voit que l'avancement des autres, remplit les siens.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare s uuid := current_setting('test.ps')::uuid; x jsonb; q text;
begin
  x := public.lire_pronos(s);
  if x::text like '%Buteur%' or x::text like '%"haut"%' or x ->> 'classement' is not null
     or not x #> '{championnats,0,pronos}' @> jsonb_build_array(jsonb_build_object('joueur', current_setting('test.pm'), 'remplis', 10)) then raise exception 'ÉCHEC pronos_secret %', x; end if;
  perform public.enregistrer_prono(current_setting('test.p1')::uuid, current_setting('test.pe')::uuid, array['C','A','B','D','','','',''], array['','','',''], '[{},{},{},{},{},{}]', array['buteur','','','']);
  if public.lire_pronos(s) #>> '{championnats,0,pronos}' not like '%"D"%' then raise exception 'ÉCHEC pronos_miens'; end if;
  foreach q in array array[format('select public.supprimer_pronos(%L)', s),
    format('select public.enregistrer_saison_pronos(%L, %L, ''27/28'', %L, now() + interval ''1 day'', ''[{}]'')', current_setting('test.og'), s, array[current_setting('test.pm'), current_setting('test.pe')])] loop
    begin
      execute q;
      raise exception 'ÉCHEC pronos_pas_a_moi : %', q;
    exception when raise_exception then if sqlerrm <> 'pronos_refuses' then raise; end if; end;
  end loop;
end $$;
-- P, étranger : rien.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$ begin
  if exists (select 1 from public.pronos_saisons where id = current_setting('test.ps')::uuid) or exists (select 1 from public.pronos_championnats where id = current_setting('test.p1')::uuid) then raise exception 'ÉCHEC pronos_etranger'; end if;
  perform public.lire_pronos(current_setting('test.ps')::uuid);
  raise exception 'ÉCHEC pronos_etranger_lit';
exception when raise_exception then if sqlerrm <> 'pronos_disparus' then raise; end if; end $$;
-- Le rappel part à qui n'a pas fini ; puis la date passe : tout se voit, plus rien ne change, et les points tombent.
reset role;
do $$ begin
  insert into public.abonnements_push (endpoint, user_id, p256dh, auth) values ('https://test.invalid/pronos', '00000000-0000-0000-0000-0000000000e1', 'x', 'y');
  perform public.rappeler_pronos();
  if (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-0000000000e1' and titre = 'Pronos foot : dernier jour') <> 1 then raise exception 'ÉCHEC pronos_rappel'; end if;
end $$;
update public.pronos_saisons set limite = now() - interval '1 minute' where id = current_setting('test.ps')::uuid;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare s uuid := current_setting('test.ps')::uuid; c uuid := current_setting('test.p1')::uuid; m text := current_setting('test.pm'); e text := current_setting('test.pe'); l text := current_setting('test.pl'); x jsonb; p jsonb;
  eq text[] := array['A','B','C','D','E','F','G','H','I','J','K','L','M','N'];
begin
  begin
    perform public.enregistrer_prono(c, e::uuid, array['A','','','','','','',''], array['','','',''], '[{},{},{},{},{},{}]', array['','','','']);
    raise exception 'ÉCHEC pronos_trop_tard';
  exception when raise_exception then if sqlerrm <> 'pronos_fermes' then raise; end if; end;
  begin
    perform public.noter_championnat(c, eq[1:13] || 'A'::text);
    raise exception 'ÉCHEC pronos_reel_faux';
  exception when raise_exception then if sqlerrm <> 'pronos_invalides' then raise; end if; end;
  perform public.noter_championnat(c, eq);
  perform public.juger_pronos(c, jsonb_build_object(m, '{"v0":true,"v1":true,"v5":false,"c0":true,"c3":true}'::jsonb, e, '{"c0":true}'::jsonb));
  perform public.juger_pronos(c, jsonb_build_object(m, '{"c3":null}'::jsonb));
  x := public.lire_pronos(s);
  select v into p from jsonb_array_elements(x #> '{championnats,0,pronos}') v where v ->> 'joueur' = m;
  -- M : A premier 5, C et B à une place 2 et 2, F (5e, vraie 6e) 2, N dernier 3 ; visions 4 + 2 + 0 ; buteur 2.
  if p -> 'points' <> '{"haut":[5,2,2,0,2,0,0,0],"bas":[0,0,0,3],"visions":[4,2,null,null,null,0],"cracks":[2,null,null,null],"total":22}' then raise exception 'ÉCHEC pronos_points %', p -> 'points'; end if;
  if x -> 'classement' <> jsonb_build_array(jsonb_build_object('joueur', m, 'titres', 1, 'points', 22), jsonb_build_object('joueur', e, 'titres', 0, 'points', 10), jsonb_build_object('joueur', l, 'titres', 0, 'points', 4)) then raise exception 'ÉCHEC pronos_classement %', x -> 'classement'; end if;
  begin
    perform public.finir_pronos(s, true);
    raise exception 'ÉCHEC pronos_finis_par_un_autre';
  exception when raise_exception then if sqlerrm <> 'pronos_refuses' then raise; end if; end;
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare s uuid := current_setting('test.ps')::uuid; g uuid := current_setting('test.og')::uuid; m text := current_setting('test.pm'); v uuid; eq text[] := array['A','B','C','D','E','F','G','H','I','J','K','L','M','N'];
begin
  begin
    perform public.finir_pronos(s, true);
    raise exception 'ÉCHEC pronos_incomplets';
  exception when raise_exception then if sqlerrm <> 'pronos_incomplets' then raise; end if; end;
  perform public.noter_championnat(current_setting('test.p2')::uuid, eq);
  perform public.finir_pronos(s, true);
  if (select palmares #>> '{0,joueur}' from public.pronos_saisons where id = s) <> m then raise exception 'ÉCHEC pronos_palmares'; end if;
  begin
    perform public.noter_championnat(current_setting('test.p2')::uuid, eq);
    raise exception 'ÉCHEC pronos_finis';
  exception when raise_exception then if sqlerrm <> 'pronos_finis' then raise; end if; end;
  perform public.finir_pronos(s, false);
  if (select palmares from public.pronos_saisons where id = s) is not null then raise exception 'ÉCHEC pronos_rouverts'; end if;
  v := public.enregistrer_palmares(g, null, '22/23', jsonb_build_array(jsonb_build_object('joueur', m, 'titres', 3, 'points', 83.8)));
  perform public.enregistrer_palmares(g, v, '23/24', jsonb_build_array(jsonb_build_object('joueur', m, 'titres', 2, 'points', 80)));
  begin
    perform public.enregistrer_palmares(g, null, '23/24', jsonb_build_array(jsonb_build_object('joueur', m)));
    raise exception 'ÉCHEC palmares_double';
  exception when raise_exception then if sqlerrm <> 'pronos_deja_la' then raise; end if; end;
  if public.mes_pronos(g)::text not like '%Buteur%' then raise exception 'ÉCHEC pronos_export'; end if;
  perform public.supprimer_pronos(v);
  if exists (select 1 from public.pronos_saisons where id = v) then raise exception 'ÉCHEC pronos_supprimes'; end if;
end $$;

-- ===== 30 : années passées =====
-- M (propriétaire) note un jeu dont on ne connaît que le champion ; E en note une autre ; P reste dehors.
do $$
declare g uuid := current_setting('test.og')::uuid; m uuid := current_setting('test.pm')::uuid; l uuid := current_setting('test.pl')::uuid; e uuid := current_setting('test.pe')::uuid; d uuid; a uuid; v uuid; q text;
begin
  insert into public.disciplines (groupe_id, nom) values (g, 'Jeu des étoiles') returning id into d;
  a := public.enregistrer_annee(d, null, ' 16/17 ', jsonb_build_array(jsonb_build_object('joueur', l), jsonb_build_object('joueur', m, 'rang', 1)));
  if (select places from public.annees_jeu where id = a and nom = '16/17') <> jsonb_build_array(jsonb_build_object('joueur', m, 'rang', 1), jsonb_build_object('joueur', l, 'rang', null)) then raise exception 'ÉCHEC annee_champion'; end if;
  foreach q in array array[
    format('select public.enregistrer_annee(%L, null, ''16/17'', %L)', d, jsonb_build_array(jsonb_build_object('joueur', m, 'rang', 1))),
    format('select public.enregistrer_annee(%L, null, ''17/18'', %L)', d, jsonb_build_array(jsonb_build_object('joueur', m))),
    format('select public.enregistrer_annee(%L, null, ''17/18'', %L)', d, jsonb_build_array(jsonb_build_object('joueur', m, 'rang', 1), jsonb_build_object('joueur', m))),
    format('select public.enregistrer_annee(%L, null, ''17/18'', %L)', d, jsonb_build_array(jsonb_build_object('joueur', gen_random_uuid(), 'rang', 1)))] loop
    begin
      execute q;
      raise exception 'ÉCHEC annee_invalide : %', q;
    exception when raise_exception then if sqlerrm not in ('annee_deja_la', 'annee_incomplete', 'joueur_hors_groupe') then raise; end if; end;
  end loop;
  -- Un jeu qui a une histoire se range sans s'effacer.
  if public.retirer_discipline(d) then raise exception 'ÉCHEC annee_jeu_efface'; end if;
  begin
    update public.annees_jeu set nom = 'Pirate' where id = a;
    raise exception 'ÉCHEC annee_directe';
  exception when insufficient_privilege then null; end;
  v := public.enregistrer_palmares(g, null, '21/22', jsonb_build_array(jsonb_build_object('joueur', m, 'champion', true), jsonb_build_object('joueur', l)));
  if (select palmares from public.pronos_saisons where id = v) <> jsonb_build_array(jsonb_build_object('joueur', m, 'champion', true), jsonb_build_object('joueur', l, 'champion', false)) then raise exception 'ÉCHEC palmares_champion'; end if;
  perform public.supprimer_pronos(v);
  if public.exporter_mes_donnees()::text not like '%annees_passees%16/17%' then raise exception 'ÉCHEC annee_export'; end if;
  perform set_config('test.ad', d::text, true); perform set_config('test.aa', a::text, true);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare d uuid := current_setting('test.ad')::uuid; a uuid := current_setting('test.aa')::uuid; p jsonb := jsonb_build_array(jsonb_build_object('joueur', current_setting('test.pe'), 'rang', 1)); n uuid; q text;
begin
  if not exists (select 1 from public.annees_jeu where id = a) then raise exception 'ÉCHEC annee_membre'; end if;
  foreach q in array array[format('select public.enregistrer_annee(%L, %L, ''16/17'', %L)', d, a, p), format('select public.supprimer_annee(%L)', a)] loop
    begin
      execute q;
      raise exception 'ÉCHEC annee_pas_a_moi : %', q;
    exception when raise_exception then if sqlerrm <> 'annee_refusee' then raise; end if; end;
  end loop;
  n := public.enregistrer_annee(d, null, '17/18', p);
  perform public.enregistrer_annee(d, n, '18/19', p);
  perform set_config('test.an', n::text, true);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare q text;
begin
  if exists (select 1 from public.annees_jeu where id = current_setting('test.aa')::uuid) then raise exception 'ÉCHEC annee_etranger'; end if;
  foreach q in array array[format('select public.supprimer_annee(%L)', current_setting('test.aa')), format('select public.enregistrer_annee(%L, null, ''19/20'', ''[]'')', current_setting('test.ad'))] loop
    begin
      execute q;
      raise exception 'ÉCHEC annee_etranger_ecrit : %', q;
    exception when raise_exception then if sqlerrm not in ('annee_disparue', 'pas_membre') then raise; end if; end;
  end loop;
end $$;
-- Le propriétaire peut enlever l'année d'un autre ; un joueur qui a une histoire reste.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin perform public.supprimer_annee(current_setting('test.an')::uuid); end $$;
reset role;
do $$ begin
  if exists (select 1 from public.annees_jeu where id = current_setting('test.an')::uuid) then raise exception 'ÉCHEC annee_supprimee'; end if;
  begin
    delete from public.joueurs where id = current_setting('test.pl')::uuid;
    raise exception 'ÉCHEC annee_joueur_efface';
  exception when raise_exception or foreign_key_violation then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
end $$;

-- ===== 31 : une saison en cours =====
-- M (propriétaire) lance, E (membre) note la fin, P reste dehors. Le jeu, rangé plus haut, ressort.
update public.disciplines set archivee = false where id = current_setting('test.ad')::uuid;
set local role authenticated;
do $$
declare g uuid := current_setting('test.og')::uuid; m uuid := current_setting('test.pm')::uuid; l uuid := current_setting('test.pl')::uuid; e uuid := current_setting('test.pe')::uuid; d uuid := current_setting('test.ad')::uuid; s uuid; v uuid; q text;
begin
  s := public.enregistrer_saison_jeu(d, null, ' 26/27 ', array[m, l], current_date + 30, true);
  perform public.enregistrer_saison_jeu(d, s, '26/27', array[m, l, e], current_date, true);
  if (select joueurs from public.saisons_jeu where id = s and nom = '26/27' and fin = current_date) <> array[m, l, e] then raise exception 'ÉCHEC saison_changee'; end if;
  foreach q in array array[
    format('select public.enregistrer_saison_jeu(%L, null, ''27/28'', %L, null, true)', d, array[m, l]),
    format('select public.enregistrer_saison_jeu(%L, %L, ''16/17'', %L, null, true)', d, s, array[m, l]),
    format('select public.enregistrer_saison_jeu(%L, %L, ''27/28'', %L, null, true)', d, s, array[m]),
    format('select public.enregistrer_saison_jeu(%L, %L, ''27/28'', %L, null, true)', d, s, array[m, m]),
    format('select public.enregistrer_saison_jeu(%L, %L, ''27/28'', %L, null, true)', d, s, array[m, gen_random_uuid()])] loop
    begin
      execute q;
      raise exception 'ÉCHEC saison_invalide : %', q;
    exception when raise_exception then if sqlerrm not in ('saison_deja_la', 'annee_deja_la', 'saison_invalide', 'joueur_hors_groupe') then raise; end if; end;
  end loop;
  foreach q in array array['update public.saisons_jeu set nom = ''Pirate''', 'select public.rappeler_saisons()', format('select public.ma_saison_jeu(%L, false)', s)] loop
    begin
      execute q;
      raise exception 'ÉCHEC saison_directe : %', q;
    exception when insufficient_privilege then null; end;
  end loop;
  if public.exporter_mes_donnees()::text not like '%saisons%26/27%' then raise exception 'ÉCHEC saison_export'; end if;
  perform set_config('test.sj', s::text, true);
end $$;
-- Le jour de la fin, les joueurs qui ont un compte sont prévenus.
reset role;
do $$ begin
  insert into public.abonnements_push (endpoint, user_id, p256dh, auth) values ('https://test.invalid/saison', '00000000-0000-0000-0000-0000000000e1', 'x', 'y');
  perform public.rappeler_saisons();
  if (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-0000000000e1' and titre = 'Jeu des étoiles 26/27') <> 1 then raise exception 'ÉCHEC saison_rappel'; end if;
end $$;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;
do $$
declare s uuid := current_setting('test.sj')::uuid; q text;
begin
  if exists (select 1 from public.saisons_jeu where id = s) then raise exception 'ÉCHEC saison_etranger'; end if;
  foreach q in array array[format('select public.supprimer_saison_jeu(%L)', s), format('select public.finir_saison_jeu(%L, null, null, ''[]'')', s), format('select public.enregistrer_saison_jeu(%L, null, ''30/31'', null, null, true)', current_setting('test.ad'))] loop
    begin
      execute q;
      raise exception 'ÉCHEC saison_etranger_ecrit : %', q;
    exception when raise_exception then if sqlerrm not in ('saison_disparue', 'pas_membre') then raise; end if; end;
  end loop;
end $$;
-- E ne règle pas la saison d'un autre, mais en note la fin : au palmarès d'abord, puis comme un match.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$
declare s uuid := current_setting('test.sj')::uuid; d uuid := current_setting('test.ad')::uuid; m uuid := current_setting('test.pm')::uuid; e uuid := current_setting('test.pe')::uuid; r uuid; a uuid; q text;
begin
  foreach q in array array[format('select public.supprimer_saison_jeu(%L)', s), format('select public.enregistrer_saison_jeu(%L, %L, ''27/28'', %L, null, true)', d, s, array[m, e])] loop
    begin
      execute q;
      raise exception 'ÉCHEC saison_pas_a_moi : %', q;
    exception when raise_exception then if sqlerrm <> 'saison_refusee' then raise; end if; end;
  end loop;
  if public.finir_saison_jeu(s, null, null, jsonb_build_array(jsonb_build_object('joueur', m, 'rang', 1), jsonb_build_object('joueur', e, 'rang', 2))) is not null then raise exception 'ÉCHEC saison_sans_match'; end if;
  select annee_id into a from public.saisons_jeu where id = s;
  if (select nom from public.annees_jeu where id = a) is distinct from '26/27' then raise exception 'ÉCHEC saison_palmares'; end if;
  begin
    perform public.finir_saison_jeu(s, null, null, '[]');
    raise exception 'ÉCHEC saison_deux_fois';
  exception when raise_exception then if sqlerrm <> 'saison_finie' then raise; end if; end;
  -- Le classement effacé, la saison reprend ; elle finit alors comme un match, et reprend encore s'il est annulé.
  perform public.supprimer_annee(a);
  r := public.finir_saison_jeu(s, jsonb_build_array(jsonb_build_object('rang', 1, 'joueurs', jsonb_build_array(e)), jsonb_build_object('rang', 2, 'joueurs', jsonb_build_array(m))), null, null);
  if not exists (select 1 from public.saisons_jeu x join public.resultats y on y.id = x.resultat_id where x.id = s and y.id = r) then raise exception 'ÉCHEC saison_match'; end if;
  perform public.annuler_resultat(r);
  perform public.finir_saison_jeu(s, null, null, jsonb_build_array(jsonb_build_object('joueur', m, 'rang', 1)));
end $$;
-- Finie, elle laisse la place à la suivante, que son auteur peut enlever.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.supprimer_saison_jeu(public.enregistrer_saison_jeu(current_setting('test.ad')::uuid, null, '27/28', array[current_setting('test.pm'), current_setting('test.pl')]::uuid[], null, false));
end $$;
reset role;

-- ===== 32 : record et titre perdus, chambrer =====
-- P (compte neuf) et M jouent dans un groupe neuf ; E reste dehors. P et M ont activé les notifications.
reset role;
insert into auth.users (id, email, aud, role) values ('00000000-0000-0000-0000-0000000000f2', 'f2@test.invalid', 'authenticated', 'authenticated');
insert into public.abonnements_push (endpoint, user_id, p256dh, auth) values
  ('https://push.invalid/32p', '00000000-0000-0000-0000-0000000000f2', 'k', 'a'), ('https://push.invalid/32m', '00000000-0000-0000-0000-00000000000b', 'k', 'a');
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}', true); end $$;
do $$
declare g uuid; d uuid;
begin
  g := public.creer_groupe('Chambrage');
  perform set_config('test.cg', g::text, true);
  perform set_config('test.ccode', public.creer_invitation(g), true);
  insert into public.disciplines (groupe_id, nom, mode, unite) values (g, 'Chambre 5 km', 'performance', 'temps') returning id into d;
  perform set_config('test.cd', d::text, true);
  perform set_config('test.cj', (select id::text from public.disciplines where groupe_id = g and nom = 'Babyfoot'), true);
  perform set_config('test.cp', public.mon_joueur(g)::text, true);
  insert into storage.objects (bucket_id, name, owner, owner_id) values ('preuves', g || '/32p.jpg', auth.uid(), auth.uid()::text);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.cg')::uuid; p uuid := current_setting('test.cp')::uuid; r uuid;
begin
  perform public.rejoindre_groupe(current_setting('test.ccode'), true);
  perform set_config('test.cm', public.mon_joueur(g)::text, true);
  insert into storage.objects (bucket_id, name, owner, owner_id) values ('preuves', g || '/32m.jpg', auth.uid(), auth.uid()::text);
  -- M gagne le premier titre et prend le premier record : personne n'a rien perdu.
  perform set_config('test.cr1', public.saisir_resultat(g, current_setting('test.cj')::uuid, jsonb_build_array(
    jsonb_build_object('rang', 1, 'joueurs', jsonb_build_array(public.mon_joueur(g))), jsonb_build_object('rang', 2, 'joueurs', jsonb_build_array(p))), now() - interval '2 hours')::text, true);
  perform set_config('test.cp1', public.saisir_performance(g, current_setting('test.cd')::uuid, public.mon_joueur(g), 1500, null, g || '/32m.jpg')::text, true);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}', true); end $$;
do $$
declare g uuid := current_setting('test.cg')::uuid; m uuid := current_setting('test.cm')::uuid;
begin
  perform public.confirmer_resultat(current_setting('test.cr1')::uuid);
  perform public.confirmer_performance(current_setting('test.cp1')::uuid);
  perform set_config('test.cr2', public.saisir_resultat(g, current_setting('test.cj')::uuid, jsonb_build_array(
    jsonb_build_object('rang', 1, 'joueurs', jsonb_build_array(public.mon_joueur(g))), jsonb_build_object('rang', 2, 'joueurs', jsonb_build_array(m))), now() - interval '1 hour')::text, true);
  perform set_config('test.cp2', public.saisir_performance(g, current_setting('test.cd')::uuid, public.mon_joueur(g), 1400, null, g || '/32p.jpg')::text, true);
end $$;
set constraints all immediate;
set constraints all deferred;
reset role;
do $$ begin
  if exists (select 1 from public.notifications where titre like 'Ton %' and lien like '/?groupe=' || current_setting('test.cg') || '&%') then raise exception 'ÉCHEC perdu_trop_tot'; end if;
  -- Tout se passe dans la même transaction : la première marque est vieillie pour garder l'ordre des saisies.
  update public.performances set saisi_le = saisi_le - interval '1 hour' where id = current_setting('test.cp1')::uuid;
end $$;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin
  perform public.confirmer_resultat(current_setting('test.cr2')::uuid);
  perform public.confirmer_performance(current_setting('test.cp2')::uuid);
  if (select joueurs from public.titres(current_setting('test.cg')::uuid)) is distinct from array[current_setting('test.cp')::uuid] then raise exception 'ÉCHEC titre_wrapper'; end if;
end $$;
set constraints all immediate;
set constraints all deferred;
reset role;
do $$ begin
  if (select string_agg(titre || ' ' || right(user_id::text, 1) || ' ' || (lien like '/?groupe=' || current_setting('test.cg') || '&page=%&cible=' || current_setting('test.cp')), ',' order by titre)
      from public.notifications where titre like 'Ton %' and lien like '/?groupe=' || current_setting('test.cg') || '&%') is distinct from 'Ton record est tombé b true,Ton titre est tombé b true' then
    raise exception 'ÉCHEC perdu : %', (select string_agg(titre || ' ' || user_id || ' ' || coalesce(lien, '-'), ',') from public.notifications where titre like 'Ton %' and lien like '/?groupe=' || current_setting('test.cg') || '&%');
  end if;
  delete from public.notifications where lien like '/?groupe=' || current_setting('test.cg') || '&%';
end $$;
-- M chambre sur le match et sur la marque de P ; cinq par jour au même endroit, rien en direct.
set local role authenticated;
do $$
declare i int; q text;
begin
  for i in 1..5 loop perform public.chambrer('match', current_setting('test.cr2')::uuid, ' Chance ' || i || ' '); end loop;
  perform public.chambrer('marque', current_setting('test.cp2')::uuid, 'Vent dans le dos');
  foreach q in array array[
    format('select public.chambrer(''match'', %L, ''Encore'')|trop_de_mots', current_setting('test.cr2')),
    format('select public.chambrer(''marque'', %L, '' x '')|mot_invalide', current_setting('test.cp2')),
    format('select public.chambrer(''marque'', %L, ''Perdu'')|mot_sans_sujet', current_setting('test.cr2')),
    format('select public.chambrer(''autre'', %L, ''Perdu'')|mot_sans_sujet', current_setting('test.cr2'))] loop
    begin
      execute split_part(q, '|', 1);
      raise exception 'ÉCHEC chambrer : %', q;
    exception when raise_exception then if sqlerrm <> split_part(q, '|', 2) then raise; end if; end;
  end loop;
  begin
    insert into public.mots (groupe_id, resultat_id, auteur, texte) values (current_setting('test.cg')::uuid, current_setting('test.cr2')::uuid, auth.uid(), 'Direct');
    raise exception 'ÉCHEC chambrer_direct';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  if (select count(*) filter (where user_id = '00000000-0000-0000-0000-0000000000f2') || '/' || count(*) from public.notifications where titre like 'Ça chambre%' and lien like '/?groupe=' || current_setting('test.cg') || '&%') <> '6/6' then raise exception 'ÉCHEC chambrer_notifie'; end if;
end $$;
set local role authenticated;
-- E ne lit, n'écrit et n'efface rien.
do $$ begin perform set_config('test.cmot', (select id::text from public.mots where performance_id = current_setting('test.cp2')::uuid), true);
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true); end $$;
do $$ begin
  if exists (select 1 from public.mots where groupe_id = current_setting('test.cg')::uuid) then raise exception 'ÉCHEC mots_etranger'; end if;
  begin
    perform public.chambrer('match', current_setting('test.cr2')::uuid, 'Dehors');
    raise exception 'ÉCHEC chambrer_etranger';
  exception when raise_exception then if sqlerrm <> 'mot_sans_sujet' then raise; end if; end;
  begin
    perform public.effacer_mot(current_setting('test.cmot')::uuid);
    raise exception 'ÉCHEC effacer_etranger';
  exception when raise_exception then if sqlerrm <> 'mot_refuse' then raise; end if; end;
end $$;
-- P, visé, lit tout et efface. Il répond ; M, présent dans la conversation, est prévenu. M n'efface pas le mot de P sur la marque de P.
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}', true); end $$;
do $$ begin
  if (select count(*) from public.mots where groupe_id = current_setting('test.cg')::uuid) <> 6 then raise exception 'ÉCHEC mots_lus'; end if;
  perform public.chambrer('marque', current_setting('test.cp2')::uuid, 'Viens la chercher');
  perform set_config('test.cmot2', (select id::text from public.mots where texte = 'Viens la chercher'), true);
  perform public.effacer_mot(current_setting('test.cmot')::uuid);
end $$;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true); end $$;
do $$ begin
  begin
    perform public.effacer_mot(current_setting('test.cmot2')::uuid);
    raise exception 'ÉCHEC effacer_pas_vise';
  exception when raise_exception then if sqlerrm <> 'mot_refuse' then raise; end if; end;
  begin
    perform public.notifier_vers(array[auth.uid()], 'x', 'x', '/?x');
    raise exception 'ÉCHEC notifier_vers_ouvert';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  if not exists (select 1 from public.notifications where titre like 'Ça chambre%' and user_id = '00000000-0000-0000-0000-00000000000b' and lien like '%&page=journal&genre=marque&id=' || current_setting('test.cp2')) then raise exception 'ÉCHEC chambrer_reponse'; end if;
  -- Gardée pour soi, une marque cache ses mots aux autres.
  update public.performances set statut = 'conteste', perso = true where id = current_setting('test.cp2')::uuid;
end $$;
set local role authenticated;
do $$ begin
  if exists (select 1 from public.mots where performance_id = current_setting('test.cp2')::uuid) then raise exception 'ÉCHEC mots_perso'; end if;
end $$;

-- ===== Anonyme =====
reset role;
set local role anon;
do $$ begin perform set_config('request.jwt.claims', '{"role":"anon"}', true); end $$;
do $$ begin
  begin
    perform 1 from public.profils;
    raise exception 'ÉCHEC anon_profils';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.groupes;
    raise exception 'ÉCHEC anon_groupes';
  exception when insufficient_privilege then null; end;
  begin
    perform public.creer_groupe('Anonymes');
    raise exception 'ÉCHEC anon_creer_groupe';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
select 'Tests RLS : tout est vert' as resultat;
rollback;
