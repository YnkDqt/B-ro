-- 99_tests_rls.sql : vérifie les droits et les règles. Tout se passe dans une transaction annulée à la fin :
-- rien n'est conservé. Joué d'abord sur Postgres local, puis collable dans Supabase > SQL Editor (après 01 à 05).
-- À jouer après 01 à 07.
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
  if (select statut from public.resultats where id = r2) <> 'conteste' then raise exception 'ÉCHEC contestation'; end if;
  begin
    perform public.annuler_resultat(r2);
    raise exception 'ÉCHEC annulation_par_autrui';
  exception when raise_exception then if sqlerrm like 'ÉCHEC%' then raise; end if; end;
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
  delete from storage.objects where name = g || '/m1.jpg';
  if (select count(*) from storage.objects) <> 1 then raise exception 'ÉCHEC suppression_preuve_d_autrui'; end if;

  -- Soirée : un résultat saisi pendant la soirée lui est rattaché.
  s := public.ouvrir_soiree(g, '');
  if public.ouvrir_soiree(g, 'Autre') <> s then raise exception 'ÉCHEC une_seule_soiree'; end if;
  perform set_config('test.s', s::text, true);
  perform set_config('test.r3', public.saisir_resultat(g, current_setting('test.baby')::uuid, jsonb_build_array(
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jp')), 'rang', 1, 'score', 10),
    jsonb_build_object('joueurs', jsonb_build_array(current_setting('test.jm')), 'rang', 2, 'score', 4)))::text, true);
  if (select soiree_id from public.resultats where id = current_setting('test.r3')::uuid) is distinct from s then raise exception 'ÉCHEC rattachement_soiree'; end if;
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
  if (select victoires from public.v_bilan_soiree where soiree_id = current_setting('test.s')::uuid and joueur_id = current_setting('test.jp')::uuid) <> 1
  then raise exception 'ÉCHEC bilan_soiree'; end if;
  perform public.fermer_soiree(current_setting('test.s')::uuid);
  -- M retire sa preuve : le record disparaît.
  delete from storage.objects where name = g || '/m1.jpg';
  perform public.retirer_preuve(current_setting('test.p1')::uuid);
  if exists (select 1 from public.v_records_historique where discipline_id = d) then raise exception 'ÉCHEC record_sans_preuve_apres_retrait'; end if;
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
  if (select count(*) from public.resultats where groupe_id = g and statut = 'confirme') <> 2 then raise exception 'ÉCHEC historique_garde'; end if;
  if exists (select 1 from public.groupes where nom = 'Solo') then raise exception 'ÉCHEC groupe_solo_supprime'; end if;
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
