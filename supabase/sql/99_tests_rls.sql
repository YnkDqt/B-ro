-- 99_tests_rls.sql : vérifie les droits. Tout se passe dans une transaction annulée à la fin :
-- rien n'est conservé. Joué d'abord sur Postgres local, puis collable dans Supabase > SQL Editor.
-- Succès : une ligne « Tests RLS : tout est vert » (le SQL Editor n'affiche que le dernier résultat).
-- Échec : une erreur « ÉCHEC … » qui nomme le test.
-- S2 : profils et registre. Les 4 rôles (propriétaire, membre, étranger, membre retiré) arrivent avec les groupes en S3.

begin;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.invalid', 'authenticated', 'authenticated');

do $$ begin
  if (select count(*) from public.profils where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b')) <> 2
  then raise exception 'ÉCHEC creation_auto : le déclencheur n''a pas créé les profils'; end if;
end $$;

-- ===== En tant que A =====
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true); end $$;

do $$
declare n int;
begin
  select count(*) into n from public.profils;
  if n <> 1 then raise exception 'ÉCHEC lecture_soi : A voit % profils au lieu de 1', n; end if;

  update public.profils set pseudo = 'Alice' where id = auth.uid();
  if (select pseudo from public.profils where id = auth.uid()) is distinct from 'Alice'
  then raise exception 'ÉCHEC maj_soi : A ne peut pas changer son pseudo'; end if;

  update public.profils set pseudo = 'Pirate' where id = '00000000-0000-0000-0000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ÉCHEC maj_autrui : A a modifié le profil de B'; end if;

  begin
    update public.profils set cree_le = now() - interval '1 year' where id = auth.uid();
    raise exception 'ÉCHEC colonne_protegee : A a modifié cree_le';
  exception when insufficient_privilege then null; end;

  begin
    insert into public.profils (id) values ('00000000-0000-0000-0000-0000000000ff');
    raise exception 'ÉCHEC insertion : A a inséré un profil';
  exception when insufficient_privilege then null; end;

  begin
    delete from public.profils where id = auth.uid();
    raise exception 'ÉCHEC suppression : A a supprimé un profil';
  exception when insufficient_privilege then null; end;

  begin
    update public.profils set pseudo = ' x' where id = auth.uid();
    raise exception 'ÉCHEC contrainte_pseudo : pseudo invalide accepté';
  exception when check_violation then null; end;

  if (select count(*) from public.migrations_appliquees) < 2
  then raise exception 'ÉCHEC registre_lecture : A ne lit pas le registre'; end if;

  begin
    insert into public.migrations_appliquees (fichier) values ('pirate.sql');
    raise exception 'ÉCHEC registre_ecriture : A a écrit dans le registre';
  exception when insufficient_privilege then null; end;

  begin
    perform public.creer_profil();
    raise exception 'ÉCHEC fonction_definer : A peut exécuter creer_profil';
  exception when insufficient_privilege then null; end;
end $$;

-- ===== En tant qu'anonyme =====
reset role;
set local role anon;
do $$ begin perform set_config('request.jwt.claims', '{"role":"anon"}', true); end $$;

do $$ begin
  begin
    perform 1 from public.profils;
    raise exception 'ÉCHEC anon_profils : anon lit les profils';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.migrations_appliquees;
    raise exception 'ÉCHEC anon_registre : anon lit le registre';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
select 'Tests RLS : tout est vert' as resultat;
rollback;
