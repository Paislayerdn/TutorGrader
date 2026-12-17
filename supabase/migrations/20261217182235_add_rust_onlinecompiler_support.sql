BEGIN;

-- The language table uses manually assigned integer IDs. Lock it so the next
-- ID is allocated safely if another migration is inserting a language too.
LOCK TABLE public.language IN EXCLUSIVE MODE;

DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM public.executor
		WHERE code = 'onlinecompiler'
			AND enabled = true
	) THEN
		RAISE EXCEPTION 'Enabled OnlineCompiler executor is required for Rust support.';
	END IF;
END;
$$;

WITH rust_language AS (
	INSERT INTO public.language (id, name)
	SELECT COALESCE(MAX(id), 0) + 1, 'Rust'
	FROM public.language
	ON CONFLICT (name) DO UPDATE
	SET name = EXCLUDED.name
	RETURNING id
)
INSERT INTO public.language_file_extension (language_id, extension)
SELECT id, 'rs'
FROM rust_language
ON CONFLICT (language_id, extension) DO NOTHING;

INSERT INTO public.executor_language (
	executor_id,
	language_id,
	compiler_id,
	enabled,
	runtime_version,
	is_default
)
SELECT e.id, l.id, 'rust-1.93', true, '1.93', true
FROM public.executor AS e
CROSS JOIN public.language AS l
WHERE e.code = 'onlinecompiler'
	AND e.enabled = true
	AND l.name = 'Rust'
ON CONFLICT (executor_id, language_id, compiler_id) DO UPDATE
SET enabled = true,
	runtime_version = EXCLUDED.runtime_version,
	is_default = true;

COMMIT;
