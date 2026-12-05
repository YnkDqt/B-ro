-- Outil d'admin (pas une migration) : remettre le mot de passe d'une personne qui l'a oublié.
-- Supabase > SQL Editor. Remplace les deux valeurs entre apostrophes, exécute, puis transmets
-- le mot de passe provisoire à la personne : elle le change ensuite dans Profil > Mot de passe.
-- Résultat attendu : « 1 compte mis à jour ». « 0 » = adresse introuvable.

with maj as (
  update auth.users
  set encrypted_password = extensions.crypt('MotDePasseProvisoire123', extensions.gen_salt('bf')),
      updated_at = now()
  where email = lower('adresse@exemple.fr')
  returning 1
)
select count(*) || ' compte(s) mis à jour' as resultat from maj;
