# Torq

A social platform for car enthusiasts — post builds, log mods, join communities, run meets, and trade parts.

Next.js 16 (App Router, Turbopack) · Prisma 7 · Supabase (Auth, Storage, Realtime, Postgres) · Tailwind v4.

## Getting started

### 1. Environment

Copy the template and fill it in:

```bash
cp .env.example .env.local
```

For local development, run the Supabase stack and read the values from it:

```bash
supabase start   # requires Docker
supabase status  # prints the API URL and keys
```

### 2. Database

Apply migrations, then bootstrap the owner account:

```bash
npx prisma migrate deploy   # or `migrate dev` while iterating
npx prisma db seed
```

The seed promotes `ayyanjpf@gmail.com` to the `owner` role. That account's
`public.users` row is created by the `on_auth_user_created` trigger at signup,
so if it hasn't signed up yet the seed prints a notice — the trigger assigns
the role automatically when it does, and re-running the seed is safe either
way.

### 3. Run it

```bash
npm run dev
```

Open http://localhost:3000.

## Roles

| Role | Can |
| --- | --- |
| `user` | Everything social: post, comment, like, share, repost, message. |
| `admin` | The above, plus remove any post/comment, suspend members, manage communities. |
| `owner` | The above, plus grant and revoke roles. |

Admin surfaces live under `/admin` and respond with a 404 to everyone else, so
the routes aren't discoverable. Authorization is enforced per Server Action —
the hidden nav link is not the boundary.

`role` and `suspended_at` are not writable by clients: the roles migration
revokes the blanket `UPDATE` grant on `public.users` from `anon`/`authenticated`
and re-grants it only on the profile columns, so neither can be changed through
Supabase's public REST API.

Suspended accounts keep read access but are refused every mutation
(`requireActiveUser` in `src/lib/auth.ts`).

## Architecture notes

- **Auth**: Supabase Auth; a DB trigger mirrors each `auth.users` row into
  `public.users`. `src/proxy.ts` (Next 16's renamed middleware) refreshes the
  session and guards protected prefixes.
- **Authorization**: the app server talks to Postgres over a privileged
  connection, so RLS is *not* what protects app traffic — each Server Action
  calls `requireUser`/`requireActiveUser`/`requireAdmin` and checks ownership.
  RLS exists to protect the same tables from Supabase's public REST/Realtime
  APIs, which any browser can reach with the anon key.
- **Uploads**: images are validated and re-encoded to WebP server-side
  (`src/lib/upload.ts`), which strips EXIF/GPS and normalizes the format.
- **Rate limiting**: Postgres-backed fixed window (`src/lib/rate-limit.ts`),
  so there's no dependency on an external service.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npx prisma db seed` | Promote the owner account |
