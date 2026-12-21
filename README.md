# NextLearn

Independent LMS based on Selleo/Mentingo snapshot 7aa00136f746736f178df35ac4d3f34e68a40138. See LICENSE for the original MIT notice. MENTINGO.md is historical documentation. Its setup and demo seed commands must never target this installation.

## Server preview

Work in /srv/nextlearn/app. Use Node 24.22.3 and pnpm 10.34.9. The preview uses a Remix SPA, NestJS API, PostgreSQL 18 with vector, Redis 8.0-m02 (source tag matching Compose) and RustFS 1.1.0. Caddy terminates HTTPS. API, S3 and cache listeners are loopback-only. Service definitions are in ops. This host is a single development environment.

Keep /srv/nextlearn/private mode 0700 and its files mode 0600. api.env contains database URLs, keys and the application origin. rustfs.env holds the matching RUSTFS_ACCESS_KEY and RUSTFS_SECRET_KEY. Never include secret files in Git, logs, screenshots or frontend builds. apps/web/.env contains only VITE_APP_URL and VITE_API_URL, both set to the HTTPS origin without a trailing slash. The generated client supplies /api.

## Build and update

Run the following on the development host. Build sequentially to limit peak memory.

    export PATH=/srv/nextlearn/runtime/node_modules/.bin:$PATH
    export NODE_OPTIONS=--max-old-space-size=3400
    HUSKY=0 pnpm install --frozen-lockfile
    pnpm exec turbo build --filter=api --filter=web --concurrency=1

Run relevant tests against disposable infrastructure. Back up the database and storage before schema changes. From the repository root apply pending migrations in a subshell.

    (set -a && . ../private/api.env && set +a && cd apps/api && pnpm db:migrate)

On a fresh migrated database only, source the same environment plus ../private/initial containing NL_ADMIN_PASSWORD. Provide NL_ADMIN_EMAIL and run pnpm db:seed-prod from apps/api. This initializes one tenant and one administrator transactionally. Change the password at first login and remove the bootstrap credential. Never run setup.sh, db:seed, seed-staging or truncate on this host.

After successful checks restart nextlearn-api, verify the journal, run ops/publish-web.sh and test the public sign-in page and API. Refresh the browser to see the new build. The previous web directory remains under /var/www/nextlearn for symlink rollback. Rebuild API from a compatible commit for rollback. Database rollback requires a verified backup and a compatibility check.

## Release gates

Provision separate production secrets and infrastructure, test restoration, restrict database privileges for administrative API paths, switch EMAIL_ADAPTER from disabled to smtp with valid credentials, isolate SCORM and user content origins, and run browser, access-control and load tests. LiveKit, external AI, payment and OAuth services require separate configuration. No vendor deployment workflow is active.
