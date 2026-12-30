# TutorGrader

TutorGrader is a programming assignment and submission grader for course use.
Targeting private use, user-centered design, and an object-oriented architecture.

## Tech Stack

**Frontend:** [Next.js 16](https://nextjs.org/docs/app), [React 19](https://react.dev/), [TypeScript 6](https://www.typescriptlang.org/docs/), [CSS Modules](https://nextjs.org/docs/app/getting-started/css)

**Backend:** [Next.js App Router](https://nextjs.org/docs/app), [Node.js](https://nodejs.org/)

**Deployment:** [Vercel](https://vercel.com/)

**Database and file storage:** [Supabase](https://supabase.com/) ([PostgreSQL](https://www.postgresql.org/) and [Storage](https://supabase.com/docs/guides/storage)), accessed through [supabase-js](https://supabase.com/docs/reference/javascript/introduction)

**Authentication and password hashing:** [jose](https://github.com/panva/jose) and [argon2](https://github.com/ranisalt/node-argon2)

**Code execution:** [OnlineCompiler](https://onlinecompiler.io/) and [Wandbox](https://wandbox.org/)

**AI (Oct - Dec 2026):** [ChatGPT 6 Instant](https://help.openai.com/en/articles/12677804-what-is-chatgpt-faq); [Claude Sonnet 5.5](https://www.anthropic.com/claude); [Codex: 6 Luna](https://openai.com/codex/)

## Environment Variables

Copy `.env.example` to `.env.local` and fill in these server-side variables:

- `SUPABASE_URL` — the Supabase project URL.
- `SUPABASE_SECRET_KEY` — a Supabase secret API key (`sb_secret_...`). Keep it server-side; it bypasses RLS.
- `AUTH_SECRET` — a random value used to sign TutorGrader session cookies.
- `JUDGE_WORKER_SECRET` — a random shared secret for the database cron job and the internal judge endpoint. Configure the same value in Supabase Vault as `tutorgrader_judge_worker_secret`.
- `GARBAGE_COLLECTION_SECRET` — a separate random shared secret for the owner-only garbage-collection route and its Edge Function.
- `ONLINECOMPILER_API_KEY` — an OnlineCompiler REST API key.

The current application does not create a browser-side Supabase client, so it does not need a publishable key. If browser code is added later, use `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; never expose `SUPABASE_SECRET_KEY` through a `NEXT_PUBLIC_*` variable.

Generate `AUTH_SECRET`, `JUDGE_WORKER_SECRET`, and `GARBAGE_COLLECTION_SECRET` locally with:

```powershell
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Run it separately for each value. Do not send the generated values in chat or commit `.env.local`.

### Where to get the values

- `SUPABASE_URL` — in the Supabase project dashboard, open **Settings > API** and copy the Project URL.
- `SUPABASE_SECRET_KEY` — open **Settings > API Keys > Publishable and secret API keys** and copy the `default` secret key (`sb_secret_...`). If the new key tab offers **Create new API keys**, create them there. Do not use the legacy `service_role` key for this variable.
- `ONLINECOMPILER_API_KEY` — sign in at [api.onlinecompiler.io](https://api.onlinecompiler.io/compilers/api-keys/) and copy an **API** key for REST requests; a WebSocket/widget key is not the same credential.
- `AUTH_SECRET` — generate a new random value locally with the command above.
- `JUDGE_WORKER_SECRET` — generate a separate random value. Use it in `.env.local`, Vercel, and the Supabase Vault secret named `tutorgrader_judge_worker_secret`.
- `GARBAGE_COLLECTION_SECRET` — generate another separate random value. Use it in `.env.local`, Vercel, and the Supabase Edge Function secret with the same name.

The garbage-collection function also needs the Supabase-managed `SUPABASE_SECRET_KEYS` environment variable visible under **Edge Functions > Secrets**. The repository config turns off Supabase's built-in JWT check for this one function; its own shared-secret check protects it instead. Redeploy that function after setting its secret. Do not disable the legacy Supabase API keys until all other deployed callers have been migrated.


## Current Project Notes

- Current application version: 1.1.0 (`package.json` is the source of truth).
- Problems support versioned drafts, published versions, test cases, and EXACT, TRIM, and FREE output comparison modes.
- Submissions are judged through the enabled executor/compiler mapping. OnlineCompiler handles visible test cases in a batch; Wandbox is available for mapped languages.
- The Supabase database setup, migrations, cron job, and Edge Function configuration are documented in [Supabase setup](supabase/README.md).

## Local Development

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Fill in the values in `.env.local` before using app features that need Supabase or OnlineCompiler. Useful checks are `npm run lint`, `npm run build`, and `npm audit`.

## Appendix

This is a coursework website for Wongsathon's KMUTNB OOP 1/69 course.

See [Documentation](https://drive.google.com/file/d/1RPJ6h8Bx2LXqqjeB6Nk2pWsYOLTH3Jtb/view?usp=drive_link) (for coursework).


## Lessons Learned

- OOP is quite useful for code reuse and easier code management.

- Website creation is difficult.

- Make best use of your limited time and plan it well.

## Acknowledgements

Special Thanks: my OOP instructor, my family, the testers/actual users, and my girlfriend (March - December 2026)

..and a huge credit to [myself](https://github.com/Paislayerdn), thank you.
