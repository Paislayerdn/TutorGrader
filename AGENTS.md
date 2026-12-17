# TutorGrader project notes

TutorGrader is a private programming-assignment grader built with Next.js App Router, React, TypeScript, Supabase, and Vercel.

## Project structure

- `app/` contains routes, page-level components, and styles.
- `components/` contains shared UI components.
- `domain/` contains application domain types and rules. Keep framework, database, and service imports out of this layer.
- `data/` contains Supabase repositories and storage/database access.
- `services/` coordinates application use cases.
- `supabase/migrations/` contains ordered SQL migrations; `supabase/functions/` contains Edge Functions.

## Working conventions

- Preserve the existing architecture and make small, focused changes.
- Reuse shared components when the same UI appears on multiple pages.
- Keep secrets in ignored `.env.local` or hosting secret stores. Never print, commit, or put secret keys in `NEXT_PUBLIC_*` variables.
- The app's server-side Supabase client uses `SUPABASE_URL` and `SUPABASE_SECRET_KEY`. Browser code, if introduced, must use a publishable key only.
- Do not modify hosted Supabase/Vercel settings or production data as part of a local code change.
- Keep the application version in `package.json` and the root entries in `package-lock.json` in sync when preparing a release.

## Useful commands

- `npm run dev` starts the local app.
- `npm run lint` runs ESLint.
- `npm run build` runs the production build and TypeScript check.
- `npm audit` checks the dependency tree.

The local environment template is `.env.example`; real local values belong in `.env.local`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
