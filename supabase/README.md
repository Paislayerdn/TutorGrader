# Supabase database

Apply every SQL file in 'migrations/' in filename order to a new project. The first migration is the TutorGrader baseline schema; later migrations add executor priority, submission status semantics and queue behavior, and exhausted-job finalization.

Deployment prerequisites:

- Provision the 'tutorgrader_backend' database role and private 'problem-files' Storage bucket.
- Configure the 'tutorgrader_judge_worker_secret' Vault secret and the judge 'pg_cron' job for the target environment.
- Review the baseline migration's cron example before use: its example command contains a production URL that must be replaced with the target deployment URL.

The application connects from server code with the Supabase secret API key and relies on server-side authorization checks. Never expose the secret key in client code or a `NEXT_PUBLIC_*` variable.

The `garbage-collect-canonical-content` Edge Function uses the platform-provided `SUPABASE_SECRET_KEYS` JSON map (the `default` key) to access Supabase. It also checks `GARBAGE_COLLECTION_SECRET` from its request header. The function config disables Supabase's JWT check because new secret keys are not JWTs; the function performs its own shared-secret check instead. Configure the same `GARBAGE_COLLECTION_SECRET` in Vercel and Supabase Edge Function secrets before deploying the updated function.

The Supabase dashboard's Edge Functions > Secrets section must expose `SUPABASE_SECRET_KEYS`. The database `pg_cron` job still calls TutorGrader's internal judge endpoint using `JUDGE_WORKER_SECRET`, stored in Vault as `tutorgrader_judge_worker_secret`.
