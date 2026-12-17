BEGIN;
CREATE TABLE campaign (
 id uuid PRIMARY KEY, slug text NOT NULL UNIQUE CHECK(slug ~ '^[a-z0-9-]+$'), display_name text NOT NULL, archived_at timestamptz(6)
);
CREATE TABLE campaign_release (
 id uuid PRIMARY KEY, campaign_id uuid NOT NULL REFERENCES campaign(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
 version text NOT NULL, manifest_sha text NOT NULL CHECK(manifest_sha ~ '^[0-9a-f]{64}$'),
 source_refs jsonb NOT NULL CHECK(jsonb_typeof(source_refs)='object'), created_at timestamptz(6) NOT NULL DEFAULT now(),
 UNIQUE(campaign_id,version), UNIQUE(campaign_id,id)
);
CREATE TABLE game_session (
 id uuid PRIMARY KEY, campaign_id uuid NOT NULL, release_id uuid NOT NULL,
 title text NOT NULL CHECK(length(title) BETWEEN 1 AND 300),
 status text NOT NULL CHECK(status IN ('planned','active','paused','closed','archived')),
 created_at timestamptz(6) NOT NULL DEFAULT now(), closed_at timestamptz(6),
 UNIQUE(id,release_id), FOREIGN KEY(campaign_id,release_id) REFERENCES campaign_release(campaign_id,id) ON UPDATE RESTRICT ON DELETE RESTRICT
);
CREATE INDEX game_session_campaign_id_status_idx ON game_session(campaign_id,status);
CREATE TABLE local_user (
 id uuid PRIMARY KEY, alias text NOT NULL CHECK(length(alias) BETWEEN 1 AND 100), disabled_at timestamptz(6)
);
CREATE TABLE admin_access_session (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES local_user(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
 token_hash text NOT NULL UNIQUE CHECK(token_hash ~ '^[a-f0-9]{64}$'), expires_at timestamptz(6) NOT NULL, revoked_at timestamptz(6)
);
CREATE TABLE admin_command_receipt (
 user_id uuid NOT NULL REFERENCES local_user(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
 request_id uuid NOT NULL, request_hash text NOT NULL CHECK(request_hash ~ '^[a-f0-9]{64}$'),
 result jsonb NOT NULL CHECK(jsonb_typeof(result)='object'), created_at timestamptz(6) NOT NULL DEFAULT now(), PRIMARY KEY(user_id,request_id)
);
CREATE TABLE session_member (
 session_id uuid NOT NULL REFERENCES game_session(id) ON UPDATE RESTRICT ON DELETE RESTRICT, id uuid NOT NULL,
 user_id uuid NOT NULL REFERENCES local_user(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
 role text NOT NULL CHECK(role IN ('dm','player','projector')), active boolean NOT NULL DEFAULT true,
 PRIMARY KEY(session_id,id), UNIQUE(session_id,user_id,role)
);
CREATE TABLE access_invite (
 id uuid PRIMARY KEY, session_id uuid NOT NULL, member_id uuid NOT NULL,
 secret_hash text NOT NULL UNIQUE CHECK(secret_hash ~ '^[a-f0-9]{64}$'), audience text NOT NULL CHECK(audience IN ('player','projector')),
 expires_at timestamptz(6) NOT NULL, redeemed_at timestamptz(6), revoked_at timestamptz(6),
 FOREIGN KEY(session_id,member_id) REFERENCES session_member(session_id,id) ON UPDATE RESTRICT ON DELETE RESTRICT
);
CREATE TABLE access_session (
 id uuid PRIMARY KEY, session_id uuid NOT NULL, member_id uuid NOT NULL,
 token_hash text NOT NULL UNIQUE CHECK(token_hash ~ '^[a-f0-9]{64}$'), audience text NOT NULL CHECK(audience IN ('player','projector')),
 expires_at timestamptz(6) NOT NULL, revoked_at timestamptz(6),
 FOREIGN KEY(session_id,member_id) REFERENCES session_member(session_id,id) ON UPDATE RESTRICT ON DELETE RESTRICT
);
CREATE TABLE dm_state (
 session_id uuid PRIMARY KEY REFERENCES game_session(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
 revision bigint NOT NULL DEFAULT 0 CHECK(revision>=0), current_act text, current_scene text, current_location text,
 flags jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(flags)='object'),
 notes jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(notes)='object'), updated_at timestamptz(6) NOT NULL DEFAULT now()
);
-- H1 sólo permite negro; publicaciones y otros modos se incorporan por migración H5.
CREATE TABLE projection_state (
 session_id uuid PRIMARY KEY REFERENCES game_session(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
 revision bigint NOT NULL DEFAULT 0 CHECK(revision>=0), mode text NOT NULL DEFAULT 'black' CHECK(mode='black'),
 updated_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE TABLE event_log (
 session_id uuid NOT NULL REFERENCES game_session(id) ON UPDATE RESTRICT ON DELETE RESTRICT, id uuid NOT NULL,
 aggregate_kind text NOT NULL, aggregate_key text NOT NULL, revision bigint NOT NULL CHECK(revision>=0), actor_member_id uuid,
 request_id uuid, event_type text NOT NULL, safe_detail jsonb NOT NULL CHECK(jsonb_typeof(safe_detail)='object'), at timestamptz(6) NOT NULL DEFAULT now(),
 PRIMARY KEY(session_id,id), UNIQUE(session_id,aggregate_kind,aggregate_key,revision),
 FOREIGN KEY(session_id,actor_member_id) REFERENCES session_member(session_id,id) ON UPDATE RESTRICT ON DELETE RESTRICT
);
CREATE INDEX event_log_session_id_at_idx ON event_log(session_id,at);
-- No DDL/DELETE ni cambios de releases para el usuario de runtime.
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='oneshots_app') THEN
  GRANT SELECT ON campaign,campaign_release TO oneshots_app;
  GRANT SELECT,INSERT,UPDATE ON game_session,local_user,admin_access_session,session_member,access_invite,access_session,dm_state,projection_state TO oneshots_app;
  GRANT SELECT,INSERT ON admin_command_receipt,event_log TO oneshots_app;
 END IF;
END $$;
COMMIT;

