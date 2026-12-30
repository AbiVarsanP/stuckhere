CREATE OR REPLACE FUNCTION public.submit_reader_response(
    p_token_hash text,
    p_respondent_token_hash text,
    p_step_number integer,
    p_status text,
    p_comment text DEFAULT NULL::text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_session_id uuid;
    v_content text;
    v_has_numbered_steps boolean;
    v_step_exists boolean;
BEGIN
    -- Validate the reader link token.
    IF p_token_hash IS NULL
       OR p_token_hash !~ '^[a-f0-9]{64}$' THEN
        RAISE EXCEPTION 'Invalid reader link.';
    END IF;

    -- Validate the anonymous respondent identity.
    IF p_respondent_token_hash IS NULL
       OR p_respondent_token_hash !~ '^[a-f0-9]{64}$' THEN
        RAISE EXCEPTION 'Invalid reader identity.';
    END IF;

    -- Validate the requested step number.
    IF p_step_number IS NULL OR p_step_number < 1 THEN
        RAISE EXCEPTION 'Invalid guide step.';
    END IF;

    -- Validate the response status, including NULL.
    IF p_status IS NULL OR p_status NOT IN ('done', 'stuck') THEN
        RAISE EXCEPTION 'Response must be done or stuck.';
    END IF;

    -- Validate optional comment length.
    IF p_comment IS NOT NULL
       AND pg_catalog.length(p_comment) > 1000 THEN
        RAISE EXCEPTION 'Comment must be 1000 characters or fewer.';
    END IF;

    -- Resolve the active reader session and its immutable guide content.
    SELECT s.id, v.content
    INTO v_session_id, v_content
    FROM public.reader_sessions AS s
    JOIN public.guide_versions AS v
        ON v.id = s.guide_version_id
    WHERE s.token_hash = p_token_hash
      AND s.revoked_at IS NULL
      AND s.expires_at > pg_catalog.now();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Reader link is invalid, expired or revoked.';
    END IF;

    -- Match the numbered-step detection in src/lib/analysis.ts.
    SELECT EXISTS (
        SELECT 1
        FROM pg_catalog.regexp_split_to_table(v_content, E'\n')
            AS split_line(line)
        CROSS JOIN LATERAL pg_catalog.regexp_match(
            pg_catalog.btrim(split_line.line, E' ' || E'\t\r\f\v'),
            '^(step[[:space:]]*)?([0-9]+)[.)][[:space:]]+(.+)$',
            'i'
        ) AS matched(captures)
        WHERE matched.captures IS NOT NULL
    )
    INTO v_has_numbered_steps;

    IF v_has_numbered_steps THEN

        -- Numbered instructions take precedence over paragraphs.
        SELECT EXISTS (
            SELECT 1
            FROM pg_catalog.regexp_split_to_table(v_content, E'\n')
                AS split_line(line)
            CROSS JOIN LATERAL pg_catalog.regexp_match(
                pg_catalog.btrim(split_line.line, E' ' || E'\t\r\f\v'),
                '^(step[[:space:]]*)?([0-9]+)[.)][[:space:]]+(.+)$',
                'i'
            ) AS matched(captures)
            WHERE matched.captures IS NOT NULL
              AND matched.captures[2]::numeric = p_step_number::numeric
        )
        INTO v_step_exists;

    ELSE

        -- Match the paragraph fallback in src/lib/analysis.ts.
        WITH paragraphs AS (
            SELECT
                ordinal,
                pg_catalog.btrim(
                    paragraph,
                    E' ' || E'\t\n\r\f\v'
                ) AS paragraph_text
            FROM pg_catalog.regexp_split_to_table(
                v_content,
                E'\n[[:space:]]*\n'
            ) WITH ORDINALITY AS split_paragraph(paragraph, ordinal)
        ),
        eligible_paragraphs AS (
            SELECT ordinal
            FROM paragraphs
            WHERE paragraph_text <> ''
              AND pg_catalog.left(paragraph_text, 1) <> '#'
              AND paragraph_text !~ '^.{1,80}:$'
        ),
        numbered_paragraphs AS (
            SELECT
                pg_catalog.row_number() OVER (ORDER BY ordinal) AS step_number
            FROM eligible_paragraphs
        )
        SELECT EXISTS (
            SELECT 1
            FROM numbered_paragraphs
            WHERE step_number = p_step_number
        )
        INTO v_step_exists;

    END IF;

    IF NOT v_step_exists THEN
        RAISE EXCEPTION 'The requested step does not exist in this guide version.';
    END IF;

    -- Insert or update this respondent's answer for this valid step.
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
$function$;

REVOKE ALL ON FUNCTION public.submit_reader_response(
    text, text, integer, text, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_reader_response(
    text, text, integer, text, text
) TO anon, authenticated;
