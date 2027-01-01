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
    v_has_explicit_steps boolean;
    v_has_numbered_steps boolean;
    v_step_exists boolean;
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

    IF p_status IS NULL OR p_status NOT IN ('done', 'stuck') THEN
        RAISE EXCEPTION 'Response must be done or stuck.';
    END IF;

    IF p_comment IS NOT NULL
       AND pg_catalog.length(p_comment) > 1000 THEN
        RAISE EXCEPTION 'Comment must be 1000 characters or fewer.';
    END IF;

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

    -- First check for explicit Step N headings.
    SELECT EXISTS (
        SELECT 1
        FROM pg_catalog.regexp_split_to_table(v_content, E'\n')
            AS split_line(line)
        CROSS JOIN LATERAL pg_catalog.regexp_match(
            pg_catalog.btrim(split_line.line, E' ' || E'\t\r\f\v'),
            '^(#{1,6}[[:space:]]*)?step[[:space:]]+([0-9]+)([[:space:]]*[:.)-][[:space:]]*|[[:space:]]+â€”[[:space:]]+|[[:space:]]+)(.*)$',
            'i'
        ) AS matched(captures)
        WHERE matched.captures IS NOT NULL
    )
    INTO v_has_explicit_steps;

    IF v_has_explicit_steps THEN

        -- Explicit Step N headings take priority.
        SELECT EXISTS (
            SELECT 1
            FROM pg_catalog.regexp_split_to_table(v_content, E'\n')
                AS split_line(line)
            CROSS JOIN LATERAL pg_catalog.regexp_match(
                pg_catalog.btrim(split_line.line, E' ' || E'\t\r\f\v'),
                '^(#{1,6}[[:space:]]*)?step[[:space:]]+([0-9]+)([[:space:]]*[:.)-][[:space:]]*|[[:space:]]+â€”[[:space:]]+|[[:space:]]+)(.*)$',
                'i'
            ) AS matched(captures)
            WHERE matched.captures IS NOT NULL
              AND matched.captures[2]::numeric = p_step_number::numeric
        )
        INTO v_step_exists;

    ELSE

        -- Check whether numbered instructions exist.
        SELECT EXISTS (
            SELECT 1
            FROM pg_catalog.regexp_split_to_table(v_content, E'\n')
                AS split_line(line)
            CROSS JOIN LATERAL pg_catalog.regexp_match(
                pg_catalog.btrim(split_line.line, E' ' || E'\t\r\f\v'),
                '^(#{1,6}[[:space:]]*)?([0-9]+)[.)][[:space:]]+(.+)$',
                'i'
            ) AS matched(captures)
            WHERE matched.captures IS NOT NULL
        )
        INTO v_has_numbered_steps;

        IF v_has_numbered_steps THEN

            -- Numbered instructions take priority over paragraphs.
            SELECT EXISTS (
                SELECT 1
                FROM pg_catalog.regexp_split_to_table(v_content, E'\n')
                    AS split_line(line)
                CROSS JOIN LATERAL pg_catalog.regexp_match(
                    pg_catalog.btrim(split_line.line, E' ' || E'\t\r\f\v'),
                    '^(#{1,6}[[:space:]]*)?([0-9]+)[.)][[:space:]]+(.+)$',
                    'i'
                ) AS matched(captures)
                WHERE matched.captures IS NOT NULL
                  AND matched.captures[2]::numeric = p_step_number::numeric
            )
            INTO v_step_exists;

        ELSE

            -- Final fallback: match the frontend's paragraph extraction.
            WITH eligible_paragraphs AS (
                SELECT
                    pg_catalog.btrim(split_paragraph.paragraph)
                        AS paragraph,
                    split_paragraph.ordinality
                FROM pg_catalog.regexp_split_to_table(
                    v_content,
                    E'\n[ \t\r]*\n'
                ) WITH ORDINALITY
                    AS split_paragraph(paragraph, ordinality)
                WHERE pg_catalog.length(
                    pg_catalog.btrim(split_paragraph.paragraph)
                ) > 0
                  AND NOT pg_catalog.btrim(
                      split_paragraph.paragraph
                  ) LIKE '#%'
                  AND pg_catalog.btrim(
                      split_paragraph.paragraph
                  ) !~ '^.{1,80}:$'
            ),
            numbered_paragraphs AS (
                SELECT
                    pg_catalog.row_number() OVER (
                        ORDER BY ordinality
                    ) AS paragraph_number
                FROM eligible_paragraphs
            )
            SELECT EXISTS (
                SELECT 1
                FROM numbered_paragraphs
                WHERE paragraph_number = p_step_number
            )
            INTO v_step_exists;

        END IF;
    END IF;

    IF NOT v_step_exists THEN
        RAISE EXCEPTION 'The requested step does not exist in this guide version.';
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
$function$;

REVOKE ALL ON FUNCTION public.submit_reader_response(
    text, text, integer, text, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_reader_response(
    text, text, integer, text, text
) TO anon, authenticated;
