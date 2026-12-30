CREATE OR REPLACE FUNCTION public.save_guide_version(
    p_guide_id uuid,
    p_expected_active_version integer,
    p_content text,
    p_model_id text,
    p_prompt_version text,
    p_findings jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_current_version integer;
    v_new_version integer;
    v_version_id uuid;
    v_analysis_id uuid;
BEGIN
    -- Validate the submitted content.
    IF p_content IS NULL
       OR pg_catalog.length(p_content) NOT BETWEEN 1 AND 12000 THEN
        RAISE EXCEPTION 'Guide content must contain between 1 and 12000 characters.';
    END IF;

    IF p_model_id IS NULL OR pg_catalog.length(pg_catalog.trim(p_model_id)) = 0 THEN
        RAISE EXCEPTION 'Model ID is required.';
    END IF;

    IF p_prompt_version IS NULL OR pg_catalog.length(pg_catalog.trim(p_prompt_version)) = 0 THEN
        RAISE EXCEPTION 'Prompt version is required.';
    END IF;

    IF p_findings IS NULL
       OR pg_catalog.jsonb_typeof(p_findings) <> 'array' THEN
        RAISE EXCEPTION 'Findings must be a JSON array.';
    END IF;

    -- Lock the guide row and verify ownership.
    SELECT g.active_version
    INTO v_current_version
    FROM public.guides AS g
    WHERE g.id = p_guide_id
      AND g.owner_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Guide not found or access denied.';
    END IF;

    -- Prevent stale edits from replacing a newer active version.
    IF v_current_version <> p_expected_active_version THEN
        RAISE EXCEPTION
            'Version conflict: expected %, but the current version is %.',
            p_expected_active_version,
            v_current_version;
    END IF;

    v_new_version := v_current_version + 1;

    -- Create the immutable new guide version.
    INSERT INTO public.guide_versions (
        guide_id,
        version_number,
        content
    )
    VALUES (
        p_guide_id,
        v_new_version,
        p_content
    )
    RETURNING id INTO v_version_id;

    -- Create the analysis record for this version.
    INSERT INTO public.analysis_runs (
        guide_version_id,
        model_id,
        prompt_version
    )
    VALUES (
        v_version_id,
        p_model_id,
        p_prompt_version
    )
    RETURNING id INTO v_analysis_id;

    -- Store findings belonging to this analysis.
    INSERT INTO public.findings (
        analysis_run_id,
        step_number,
        issue_type,
        evidence,
        explanation,
        suggestion
    )
    SELECT
        v_analysis_id,
        f.step_number,
        f.issue_type,
        f.evidence,
        f.explanation,
        f.suggestion
    FROM pg_catalog.jsonb_to_recordset(p_findings) AS f(
        step_number integer,
        issue_type text,
        evidence text,
        explanation text,
        suggestion text
    );

    -- Make the new version active only after all inserts succeed.
    UPDATE public.guides
    SET active_version = v_new_version
    WHERE id = p_guide_id
      AND owner_id = auth.uid();

    RETURN v_new_version;
END;
$$;

REVOKE ALL ON FUNCTION public.save_guide_version(
    uuid, integer, text, text, text, jsonb
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.save_guide_version(
    uuid, integer, text, text, text, jsonb
) TO authenticated;
