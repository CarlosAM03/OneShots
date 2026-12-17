\set ON_ERROR_STOP on
BEGIN;
-- Ejecutar sólo en base de prueba. Ningún cambio se conserva.
SET LOCAL ROLE oneshots_app;
DO $$ BEGIN
 BEGIN
  UPDATE campaign_release SET version='forbidden' WHERE version='fixture-h1';
  RAISE EXCEPTION 'runtime puede modificar releases';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  CREATE TABLE forbidden_test(id integer);
  RAISE EXCEPTION 'runtime tiene DDL';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $$;
RESET ROLE;
DO $$ DECLARE c uuid; r uuid; BEGIN
 SELECT id INTO c FROM campaign WHERE slug='crampus';
 SELECT id INTO r FROM campaign_release WHERE version='fixture-h1';
 IF c IS NULL OR r IS NULL THEN RAISE EXCEPTION 'fixture ausente'; END IF;
 BEGIN
  INSERT INTO game_session(id,campaign_id,release_id,title,status) VALUES(gen_random_uuid(),c,r,'cross-campaign','planned');
  RAISE EXCEPTION 'FK compuesta no protege el release';
 EXCEPTION WHEN foreign_key_violation THEN NULL;
 END;
END $$;
ROLLBACK;

