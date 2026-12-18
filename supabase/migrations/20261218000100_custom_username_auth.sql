
BEGIN;

-- Custom accounts for Customer and Property Owner.
-- Existing Supabase Auth and Admin data remain unchanged.

CREATE TABLE public.app_users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    full_name TEXT NOT NULL,
    username TEXT NOT NULL,
    username_normalized TEXT NOT NULL,

    password_hash TEXT NOT NULL,

    role_name VARCHAR(30) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT app_users_username_not_empty
        CHECK (char_length(username) > 0),

    CONSTRAINT app_users_username_normalized_not_empty
        CHECK (char_length(username_normalized) > 0),

    CONSTRAINT app_users_username_normalized_lowercase
        CHECK (username_normalized = lower(username)),

    CONSTRAINT app_users_full_name_not_empty
        CHECK (char_length(full_name) > 0),

    CONSTRAINT app_users_password_hash_not_empty
        CHECK (char_length(password_hash) > 0),

    CONSTRAINT app_users_role_allowed
        CHECK (role_name IN ('Customer', 'Property Owner'))
);

CREATE UNIQUE INDEX app_users_username_normalized_uidx
    ON public.app_users(username_normalized);


-- Server-side sessions. Only SHA-256 token hashes are stored.

CREATE TABLE public.app_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,

    token_hash VARCHAR(64) NOT NULL UNIQUE,

    expires_at TIMESTAMPTZ NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT app_sessions_user_fkey
        FOREIGN KEY (user_id)
        REFERENCES public.app_users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT app_sessions_token_hash_format
        CHECK (token_hash ~ '^[a-f0-9]{64}$')
);

CREATE INDEX app_sessions_user_id_idx
    ON public.app_sessions(user_id);

CREATE INDEX app_sessions_expires_at_idx
    ON public.app_sessions(expires_at);


-- Enable Row Level Security.

ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_sessions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.app_users
    FROM PUBLIC, anon, authenticated;

REVOKE ALL ON TABLE public.app_sessions
    FROM PUBLIC, anon, authenticated;

-- Server-side service role access only.

GRANT ALL ON TABLE public.app_users TO service_role;
GRANT ALL ON TABLE public.app_sessions TO service_role;

-- Refresh PostgREST schema cache.

NOTIFY pgrst, 'reload schema';

COMMIT;
