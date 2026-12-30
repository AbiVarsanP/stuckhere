-- StuckHere: persistent guides, versions and AI analysis history

-- 1. Guide identity and ownership
CREATE TABLE public.guides (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    owner_id text NOT NULL DEFAULT auth.uid()
        REFERENCES auth."user"(id) ON DELETE CASCADE,

    title text NOT NULL
        CHECK (length(trim(title)) BETWEEN 1 AND 150),

    active_version integer NOT NULL DEFAULT 1
        CHECK (active_version > 0),

    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX guides_owner_idx
    ON public.guides(owner_id);


-- 2. Immutable guide versions
CREATE TABLE public.guide_versions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    guide_id uuid NOT NULL
        REFERENCES public.guides(id) ON DELETE CASCADE,

    version_number integer NOT NULL
        CHECK (version_number > 0),

    content text NOT NULL
        CHECK (length(content) BETWEEN 1 AND 12000),

    created_at timestamptz NOT NULL DEFAULT now(),

    UNIQUE (guide_id, version_number)
);

CREATE INDEX guide_versions_guide_idx
    ON public.guide_versions(guide_id, version_number);


-- 3. AI analysis history
CREATE TABLE public.analysis_runs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    guide_version_id uuid NOT NULL
        REFERENCES public.guide_versions(id) ON DELETE CASCADE,

    model_id text NOT NULL,
    prompt_version text NOT NULL,

    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX analysis_runs_version_idx
    ON public.analysis_runs(guide_version_id);


-- 4. Individual AI findings
CREATE TABLE public.findings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    analysis_run_id uuid NOT NULL
        REFERENCES public.analysis_runs(id) ON DELETE CASCADE,

    step_number integer NOT NULL
        CHECK (step_number > 0),

    issue_type text NOT NULL
        CHECK (issue_type IN (
            'Missing prerequisites',
            'Unspecified version',
            'Ambiguous action',
            'Missing expected output',
            'Missing recovery instruction'
        )),

    evidence text NOT NULL,
    explanation text NOT NULL,
    suggestion text NOT NULL,

    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX findings_analysis_idx
    ON public.findings(analysis_run_id);


-- 5. Enable Row-Level Security
ALTER TABLE public.guides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guide_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analysis_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.findings ENABLE ROW LEVEL SECURITY;


-- 6. Guide policies
CREATE POLICY guides_select_own
    ON public.guides FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = owner_id);

CREATE POLICY guides_insert_own
    ON public.guides FOR INSERT TO authenticated
    WITH CHECK ((SELECT auth.uid()) = owner_id);

CREATE POLICY guides_update_own
    ON public.guides FOR UPDATE TO authenticated
    USING ((SELECT auth.uid()) = owner_id)
    WITH CHECK ((SELECT auth.uid()) = owner_id);

CREATE POLICY guides_delete_own
    ON public.guides FOR DELETE TO authenticated
    USING ((SELECT auth.uid()) = owner_id);


-- 7. Version policies: read and insert only
CREATE POLICY versions_select_own
    ON public.guide_versions FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.guides g
            WHERE g.id = guide_versions.guide_id
              AND g.owner_id = (SELECT auth.uid())
        )
    );

CREATE POLICY versions_insert_own
    ON public.guide_versions FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.guides g
            WHERE g.id = guide_versions.guide_id
              AND g.owner_id = (SELECT auth.uid())
        )
    );


-- 8. Analysis run policies: read and insert only
CREATE POLICY analysis_select_own
    ON public.analysis_runs FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.guide_versions v
            JOIN public.guides g ON g.id = v.guide_id
            WHERE v.id = analysis_runs.guide_version_id
              AND g.owner_id = (SELECT auth.uid())
        )
    );

CREATE POLICY analysis_insert_own
    ON public.analysis_runs FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.guide_versions v
            JOIN public.guides g ON g.id = v.guide_id
            WHERE v.id = analysis_runs.guide_version_id
              AND g.owner_id = (SELECT auth.uid())
        )
    );


-- 9. Finding policies: read and insert only
CREATE POLICY findings_select_own
    ON public.findings FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.analysis_runs a
            JOIN public.guide_versions v
                ON v.id = a.guide_version_id
            JOIN public.guides g
                ON g.id = v.guide_id
            WHERE a.id = findings.analysis_run_id
              AND g.owner_id = (SELECT auth.uid())
        )
    );

CREATE POLICY findings_insert_own
    ON public.findings FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.analysis_runs a
            JOIN public.guide_versions v
                ON v.id = a.guide_version_id
            JOIN public.guides g
                ON g.id = v.guide_id
            WHERE a.id = findings.analysis_run_id
              AND g.owner_id = (SELECT auth.uid())
        )
    );


-- 10. Data API permissions
GRANT SELECT, INSERT, UPDATE, DELETE
    ON public.guides TO authenticated;

GRANT SELECT, INSERT
    ON public.guide_versions TO authenticated;

GRANT SELECT, INSERT
    ON public.analysis_runs TO authenticated;

GRANT SELECT, INSERT
    ON public.findings TO authenticated;
