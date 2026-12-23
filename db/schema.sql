CREATE TABLE IF NOT EXISTS services (
  id integer PRIMARY KEY,
  name text NOT NULL,
  rotation_after integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS providers (
  id integer PRIMARY KEY,
  name text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  monthly_quota integer NOT NULL DEFAULT 10 CHECK (monthly_quota > 0),
  quota_month text NOT NULL DEFAULT '',
  used integer NOT NULL DEFAULT 0 CHECK (used >= 0 AND used <= monthly_quota)
);
CREATE TABLE IF NOT EXISTS provider_services (
  provider_id integer REFERENCES providers(id),
  service_id integer REFERENCES services(id),
  PRIMARY KEY (provider_id, service_id)
);
CREATE TABLE IF NOT EXISTS leads (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_name text NOT NULL,
  mobile text NOT NULL,
  city text NOT NULL,
  service_id integer NOT NULL REFERENCES services(id),
  description text NOT NULL,
  status text NOT NULL CHECK (status IN ('allocated','pending')),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (mobile, service_id)
);
CREATE TABLE IF NOT EXISTS assignments (
  lead_id bigint REFERENCES leads(id),
  provider_id integer REFERENCES providers(id),
  received_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (lead_id, provider_id)
);
CREATE INDEX IF NOT EXISTS assignments_provider ON assignments(provider_id, received_at DESC);
CREATE TABLE IF NOT EXISTS notifications (
  lead_id bigint NOT NULL,
  provider_id integer NOT NULL,
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','sent','failed')),
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  PRIMARY KEY (lead_id, provider_id),
  FOREIGN KEY (lead_id, provider_id) REFERENCES assignments(lead_id, provider_id)
);
CREATE TABLE IF NOT EXISTS payments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  provider_id integer NOT NULL REFERENCES providers(id),
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','succeeded','failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS payment_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id text NOT NULL UNIQUE,
  payment_id bigint NOT NULL REFERENCES payments(id),
  outcome text NOT NULL CHECK (outcome IN ('succeeded','failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO services(id,name) VALUES (1,'Service 1'),(2,'Service 2'),(3,'Service 3')
ON CONFLICT DO NOTHING;
INSERT INTO providers(id,name) SELECT n, 'Provider ' || n FROM generate_series(1,8) n
ON CONFLICT DO NOTHING;
INSERT INTO provider_services(provider_id,service_id)
SELECT n, CASE WHEN n <= 4 THEN 1 ELSE 2 END FROM generate_series(1,8) n
UNION ALL SELECT n,3 FROM generate_series(1,8) n
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS allocation_rules (
  service_id integer PRIMARY KEY REFERENCES services(id),
  mandatory integer[] NOT NULL,
  rotation integer[] NOT NULL,
  rotating_count integer NOT NULL CHECK (rotating_count > 0)
);
INSERT INTO allocation_rules(service_id,mandatory,rotation,rotating_count) VALUES
  (1,ARRAY[1],ARRAY[2,3,4],2),
  (2,ARRAY[5],ARRAY[6,7,8],2),
  (3,ARRAY[1,4],ARRAY[2,3,5,6,7,8],1)
ON CONFLICT DO NOTHING;
