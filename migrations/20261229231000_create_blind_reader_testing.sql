-- ============================================================
-- StuckHere: Blind reader testing
-- ============================================================

-- One reader link is tied to one immutable guide version.
CREATE TABLE public.reader_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    guide_version_id uuid NOT NULL
        REFERENCES public.guide_versions(id) ON DELETE CASCADE,

    owner_id text NOT NULL
        REFERENCES auth."user"(id) ON DELETE CASCADE,

    -- SHA-256 hex digest of the secret reader token.
    token_hash text NOT NULL UNIQUE
        CHECK (token_hash ~ '^[a-f0-9]{64}$'),

    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Anonymous reader responses. A respondent is identified by a
-- separate browser-generated secret hash, not an account.
CREATE TABLE public.reader_responses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    session_id uuid NOT NULL
        REFERENCES public.reader_sessions(id) ON DELETE CASCADE,

    respondent_token_hash text NOT NULL
        CHECK (respondent_token_hash ~ '^[a-f0-9]{64}$'),

    step_number integer NOT NULL
        CHECK (step_number > 0),

    status text NOT NULL
        CHECK (status IN ('done', 'stuck')),

    comment text
        CHECK (comment IS NULL OR length(comment) <= 1000),

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    UNIQUE (session_id, respondent_token_hash, step_number)
);

CREATE INDEX reader_sessions_owner_idx
    ON public.reader_sessions(owner_id);

CREATE INDEX reader_responses_session_idx
    ON public.reader_responses(session_id);

-- ============================================================
-- Row-level security
-- ============================================================

ALTER TABLE public.reader_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reader_responses ENABLE ROW LEVEL SECURITY;

-- Authors can only see their own reader sessions.
CREATE POLICY reader_sessions_select_own
ON public.reader_sessions
FOR SELECT
TO authenticated
USING (owner_id = auth.uid());

-- Authors can only see responses belonging to their sessions.
CREATE POLICY reader_responses_select_own
ON public.reader_responses
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.reader_sessions AS s
        WHERE s.id = session_id
          AND s.owner_id = auth.uid()
    )
);

-- No direct reader table writes from browser clients.
REVOKE ALL ON TABLE public.reader_sessions
    FROM PUBLIC, anon, authenticated;

REVOKE ALL ON TABLE public.reader_responses
    FROM PUBLIC, anon, authenticated;

-- Authors can read sessions and responses, with RLS enforcement.
GRANT SELECT ON TABLE public.reader_sessions TO authenticated;
GRANT SELECT ON TABLE public.reader_responses TO authenticated;

-- ============================================================
-- Create a reader session (authenticated author only)
-- ============================================================

CREATE OR REPLACE FUNCTION public.create_reader_session(
    p_guide_version_id uuid,
    p_token_hash text,
    p_expires_at timestamptz
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_guide_id uuid;
    v_session_id uuid;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication is required.';
    END IF;

    IF p_token_hash IS NULL
       OR p_token_hash !~ '^[a-f0-9]{64}$' THEN
        RAISE EXCEPTION 'A valid SHA-256 token hash is required.';
    END IF;

    IF p_expires_at IS NULL
       OR p_expires_at <= pg_catalog.now()
       OR p_expires_at > pg_catalog.now() + interval '30 days' THEN
        RAISE EXCEPTION 'Expiry must be within the next 30 days.';
    END IF;

    SELECT v.guide_id
    INTO v_guide_id
    FROM public.guide_versions AS v
    JOIN public.guides AS g ON g.id = v.guide_id
    WHERE v.id = p_guide_version_id
      AND g.owner_id = auth.uid();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Guide version not found or access denied.';
    END IF;

    INSERT INTO public.reader_sessions (
        guide_version_id,
        owner_id,
        token_hash,
        expires_at
    )
    VALUES (
        p_guide_version_id,
        auth.uid(),
        p_token_hash,
        p_expires_at
    )
    RETURNING id INTO v_session_id;

    RETURN v_session_id;
END;
$$;

-- ============================================================
-- Resolve a reader link.
-- Intentionally returns NO AI findings or author information.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_reader_guide(
    p_token_hash text
)
RETURNS TABLE (
    session_id uuid,
    guide_title text,
    version_number integer,
    content text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        s.id,
        g.title,
        v.version_number,
        v.content
    FROM public.reader_sessions AS s
    JOIN public.guide_versions AS v
        ON v.id = s.guide_version_id
    JOIN public.guides AS g
        ON g.id = v.guide_id
    WHERE s.token_hash = p_token_hash
      AND s.revoked_at IS NULL
      AND s.expires_at > pg_catalog.now()
      AND p_token_hash ~ '^[a-f0-9]{64}$';
$$;

-- ============================================================
-- Submit or update an anonymous reader's response.
-- ============================================================

CREATE OR REPLACE FUNCTION public.submit_reader_response(
    p_token_hash text,
    p_respondent_token_hash text,
    p_step_number integer,
    p_status text,
    p_comment text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_session_id uuid;
BEGIN
    IF p_token_hash IS NULL
       OR p_token_hash !~ '^[a-f0-9]{64}$' THEN
        RAISE EXCEPTION 'Invalid reader link.';
    END IF;

    IF p_respondent_token_hash IS NULL
       OR p_respondent_token_hash !~ '^[a-f0-9]{64}$' THEN
        RAISE EXCEPTION 'Invalid reader identity.';
    END IF;

    IF p_step_number IS NULL OR p_step_number < 1 THEN
        RAISE EXCEPTION 'Invalid guide step.';
    END IF;

    IF p_status NOT IN ('done', 'stuck') THEN
        RAISE EXCEPTION 'Response must be done or stuck.';
    END IF;

    IF p_comment IS NOT NULL
       AND pg_catalog.length(p_comment) > 1000 THEN
        RAISE EXCEPTION 'Comment must be 1000 characters or fewer.';
    END IF;

    SELECT s.id
    INTO v_session_id
    FROM public.reader_sessions AS s
    WHERE s.token_hash = p_token_hash
      AND s.revoked_at IS NULL
      AND s.expires_at > pg_catalog.now();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Reader link is invalid, expired or revoked.';
    END IF;

    INSERT INTO public.reader_responses (
        session_id,
        respondent_token_hash,
        step_number,
        status,
        comment
    )
    VALUES (
        v_session_id,
        p_respondent_token_hash,
        p_step_number,
        p_status,
        p_comment
    )
    ON CONFLICT (
        session_id,
        respondent_token_hash,
        step_number
    )
    DO UPDATE SET
        status = EXCLUDED.status,
        comment = EXCLUDED.comment,
        updated_at = pg_catalog.now();
END;
$$;

-- ============================================================
-- Function permissions
-- ============================================================

REVOKE ALL ON FUNCTION public.create_reader_session(
    uuid, text, timestamptz
) FROM PUBLIC;

REVOKE ALL ON FUNCTION public.get_reader_guide(
    text
) FROM PUBLIC;

REVOKE ALL ON FUNCTION public.submit_reader_response(
    text, text, integer, text, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_reader_session(
    uuid, text, timestamptz
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_reader_guide(
    text
) TO anon, authenticated;

GRANT EXECUTE ON FUNCTION public.submit_reader_response(
    text, text, integer, text, text
) TO anon, authenticated;
