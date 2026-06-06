-- gen_random_uuid() is built into Postgres 13+.

DO $$
BEGIN
  CREATE TYPE education_level AS ENUM (
    'high_school', 'diploma', 'associate', 'bachelor', 'master', 'phd', 'other'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

CREATE TABLE IF NOT EXISTS users (
  id                uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
  name              text            NOT NULL CHECK (length(btrim(name)) > 0),
  age               integer         NOT NULL CHECK (age BETWEEN 13 AND 120),
  city              text            NOT NULL CHECK (length(btrim(city)) > 0),
  education_level   education_level NOT NULL,
  goals             text[]          NOT NULL DEFAULT '{}',
  score_self_growth numeric(5,2)    NOT NULL CHECK (score_self_growth BETWEEN 0 AND 100),
  created_at        timestamptz     NOT NULL DEFAULT now(),
  updated_at        timestamptz     NOT NULL DEFAULT now()
);

-- case-insensitive city lookups
CREATE INDEX IF NOT EXISTS idx_users_city_lower ON users (lower(city));
-- "shares at least one goal" via the && overlap operator
CREATE INDEX IF NOT EXISTS idx_users_goals_gin ON users USING gin (goals);
-- age band pre-filtering
CREATE INDEX IF NOT EXISTS idx_users_age ON users (age);
CREATE INDEX IF NOT EXISTS idx_users_self_growth ON users (score_self_growth);
