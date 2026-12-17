DO $merge_cleanup$
DECLARE
    v_problem_ids uuid[];
    v_problem_id uuid;
    v_version_count integer;
    v_orphan_stuff_ids uuid[];
    v_test_case_ids uuid[];
    v_deleted_submissions integer;
    v_deleted_versions integer;
    v_deleted_test_cases integer;
    v_deleted_stuff integer;
BEGIN
    LOCK TABLE
        public.problem,
        public.problem_version,
        public.problem_version_language,
        public.problem_version_stuff,
        public.problem_version_test_case,
        public.submission,
        public.test_result,
        public.submission_judge_queue,
        public.submission_compile_error,
        public.test_case,
        public.stuff,
        public.canonical_storage_gc_queue
    IN SHARE ROW EXCLUSIVE MODE;

    SELECT array_agg(candidate.id)
    INTO v_problem_ids
    FROM (
        SELECT DISTINCT p.id
        FROM public.problem AS p
        JOIN public.problem_version AS current_version
          ON current_version.problem_id = p.id
         AND current_version.version_number = p.current_version_number
        WHERE p.current_version_number = 8
          AND current_version.name = 'Merge'
          AND EXISTS (
              SELECT 1
              FROM public.problem_version AS version_four
              WHERE version_four.problem_id = p.id
                AND version_four.version_number = 4
                AND version_four.name = 'Merge'
                AND version_four.status = 'PUBLISHED'
          )
    ) AS candidate;

    IF COALESCE(array_length(v_problem_ids, 1), 0) = 0 THEN
        RAISE NOTICE 'No Merge problem at version 8 found; skipping cleanup.';
        RETURN;
    END IF;

    IF array_length(v_problem_ids, 1) <> 1 THEN
        RAISE EXCEPTION 'Expected one Merge problem at version 8; found %.',
            array_length(v_problem_ids, 1);
    END IF;

    v_problem_id := v_problem_ids[1];

    SELECT count(*)
    INTO v_version_count
    FROM public.problem_version AS pv
    WHERE pv.problem_id = v_problem_id
      AND pv.name = 'Merge'
      AND pv.status = 'PUBLISHED'
      AND pv.version_number BETWEEN 1 AND 8;

    IF v_version_count <> 8 OR (
        SELECT count(*)
        FROM public.problem_version AS pv
        WHERE pv.problem_id = v_problem_id
    ) <> 8 THEN
        RAISE EXCEPTION 'Merge version history changed; expected exactly published versions 1 through 8.';
    END IF;

    SELECT array_agg(DISTINCT candidate.stuff_id)
    INTO v_orphan_stuff_ids
    FROM (
        SELECT pvs.stuff_id
        FROM public.problem_version_stuff AS pvs
        WHERE pvs.problem_id = v_problem_id
          AND pvs.version_number > 4
        UNION
        SELECT s.source_stuff_id
        FROM public.submission AS s
        WHERE s.problem_id = v_problem_id
    ) AS candidate;

    SELECT array_agg(DISTINCT pvtc.test_case_id)
    INTO v_test_case_ids
    FROM public.problem_version_test_case AS pvtc
    WHERE pvtc.problem_id = v_problem_id
      AND pvtc.version_number > 4;

    UPDATE public.problem
    SET current_version_number = 4,
        current_draft_number = NULL,
        updated_at = now()
    WHERE id = v_problem_id;

    DELETE FROM public.submission AS s
    WHERE s.problem_id = v_problem_id;
    GET DIAGNOSTICS v_deleted_submissions = ROW_COUNT;

    ALTER TABLE public.problem_version
        DISABLE TRIGGER prevent_published_version_change;
    ALTER TABLE public.problem_version_language
        DISABLE TRIGGER prevent_published_version_language_change;
    ALTER TABLE public.problem_version_stuff
        DISABLE TRIGGER prevent_published_version_stuff_change;
    ALTER TABLE public.problem_version_test_case
        DISABLE TRIGGER prevent_published_version_test_case_change;

    DELETE FROM public.problem_version AS pv
    WHERE pv.problem_id = v_problem_id
      AND pv.version_number > 4;
    GET DIAGNOSTICS v_deleted_versions = ROW_COUNT;

    ALTER TABLE public.problem_version_test_case
        ENABLE TRIGGER prevent_published_version_test_case_change;
    ALTER TABLE public.problem_version_stuff
        ENABLE TRIGGER prevent_published_version_stuff_change;
    ALTER TABLE public.problem_version_language
        ENABLE TRIGGER prevent_published_version_language_change;
    ALTER TABLE public.problem_version
        ENABLE TRIGGER prevent_published_version_change;

    DELETE FROM public.test_case AS tc
    WHERE tc.id = ANY(COALESCE(v_test_case_ids, ARRAY[]::uuid[]))
      AND NOT EXISTS (
          SELECT 1
          FROM public.problem_version_test_case AS pvtc
          WHERE pvtc.test_case_id = tc.id
      );
    GET DIAGNOSTICS v_deleted_test_cases = ROW_COUNT;

    WITH deleted_stuff AS (
        DELETE FROM public.stuff AS s
        WHERE s.id = ANY(COALESCE(v_orphan_stuff_ids, ARRAY[]::uuid[]))
          AND NOT EXISTS (
              SELECT 1
              FROM public.problem_version_stuff AS pvs
              WHERE pvs.stuff_id = s.id
          )
          AND NOT EXISTS (
              SELECT 1
              FROM public.submission AS submission
              WHERE submission.source_stuff_id = s.id
          )
          AND NOT EXISTS (
              SELECT 1
              FROM public.stuff AS other
              WHERE other.id <> s.id
                AND other.bucket = s.bucket
                AND other.storage_path = s.storage_path
          )
        RETURNING s.id, s.bucket, s.storage_path
    )
    INSERT INTO public.canonical_storage_gc_queue (id, bucket, storage_path)
    SELECT deleted_stuff.id, deleted_stuff.bucket, deleted_stuff.storage_path
    FROM deleted_stuff
    ON CONFLICT (bucket, storage_path) DO NOTHING;
    GET DIAGNOSTICS v_deleted_stuff = ROW_COUNT;

    RAISE NOTICE
        'Merge cleanup complete: % submissions, % versions, % test cases removed; % source/attachment files queued for garbage collection.',
        v_deleted_submissions,
        v_deleted_versions,
        v_deleted_test_cases,
        v_deleted_stuff;
END;
$merge_cleanup$;
