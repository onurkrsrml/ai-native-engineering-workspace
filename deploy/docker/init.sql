CREATE TABLE trial (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    id uuid NOT NULL UNIQUE,
    created_at timestamptz NOT NULL
);

CREATE SCHEMA identity;
CREATE SCHEMA asset;

CREATE TABLE identity.organizations (
    id uuid PRIMARY KEY
);
CREATE TABLE identity.users (
    id uuid PRIMARY KEY,
    org_id uuid NOT NULL REFERENCES identity.organizations (id),
    user_name varchar(256) NOT NULL,
    normalized_user_name varchar(256) NOT NULL UNIQUE,
    email varchar(256),
    normalized_email varchar(256),
    email_confirmed boolean NOT NULL,
    password_hash text NOT NULL,
    security_stamp text NOT NULL,
    concurrency_stamp text,
    phone_number text,
    phone_number_confirmed boolean NOT NULL,
    two_factor_enabled boolean NOT NULL,
    lockout_end timestamptz,
    lockout_enabled boolean NOT NULL,
    access_failed_count integer NOT NULL CHECK (access_failed_count BETWEEN 0 AND 5),
    can_read_inventory boolean NOT NULL,
    challenge_hash text UNIQUE,
    challenge_expires timestamptz,
    UNIQUE (id, org_id),
    CHECK ((challenge_hash IS NULL) = (challenge_expires IS NULL))
);
CREATE TABLE identity.user_tokens (
    user_id uuid NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
    login_provider text NOT NULL,
    name text NOT NULL,
    value text,
    PRIMARY KEY (user_id, login_provider, name)
);
CREATE TABLE identity.sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL,
    org_id uuid NOT NULL,
    started timestamptz NOT NULL,
    last_seen timestamptz NOT NULL,
    revoked boolean NOT NULL,
    expired boolean NOT NULL,
    FOREIGN KEY (user_id, org_id) REFERENCES identity.users (id, org_id),
    CHECK (last_seen >= started)
);
CREATE TABLE asset.inventory_preview (
    org_id uuid PRIMARY KEY REFERENCES identity.organizations (id),
    content text NOT NULL
);

INSERT INTO identity.organizations (id) VALUES
    ('019b0000-0000-7000-8000-000000000001'),
    ('019b0000-0000-7000-8000-000000000002');
INSERT INTO asset.inventory_preview (org_id, content) VALUES
    ('019b0000-0000-7000-8000-000000000001', 'Kuzey kurumu deneme envanteri'),
    ('019b0000-0000-7000-8000-000000000002', 'Güney kurumu deneme envanteri');
