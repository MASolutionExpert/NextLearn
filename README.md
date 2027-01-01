# NextLearn
[راهنمای فارسی مراحل، وضعیت و انتقال سرور](docs/LEAN-ROADMAP.fa.md)

Independent LMS based on Selleo upstream snapshot 7aa00136f746736f178df35ac4d3f34e68a40138. Keep the original MIT notice in LICENSE. NEXTLEARN.md documents the original development setup. Do not run demo seeds against a populated database.

## Docker preview

The current development deployment uses ops/compose.yml. The original docker-compose.yml is still available for the base project. The preview runs NestJS on Node 24, React Router 7 in SPA mode behind Nginx, Caddy for automatic HTTPS, PostgreSQL 16 with pgvector, Redis and RustFS. Caddy uses host networking on Linux. Only Caddy should accept public application traffic. The API, web and storage ports are bound to loopback. PostgreSQL and Redis are internal.

Use the existing host in /srv/nextlearn/app. Keep the compose interpolation file, db.env, api.env, rustfs.env and Caddy state outside the repository. NL_PRIVATE points to that private directory. NL_TAG identifies the tested API and web images. Use mode 0700 on the private directory and 0600 for credential files. Never export Docker inspection output or rendered configuration with secrets. Configure the registry mirror at the Docker daemon level if required by the network.

## AI access

By default only administrators of the managing tenant with tenant management and AI permissions can use AI. Support sessions are excluded. The policy filters effective access without editing saved role grants or provider settings. To restore role-based AI access, set NEXTLEARN_AI_ACCESS=roles in the private API environment, recreate the API and sign in again. Remove this override to restrict access again.

## Updating an existing deployment

Use the pinned Node and pnpm versions on Linux x86_64. Run tests before publishing. The build script accepts an image tag and needs Docker access. It builds from the workspace with the locked dependency tree, then packages production dependencies, compiled API and browser assets into separate images. Set only public VITE_API_URL and VITE_APP_URL to the HTTPS origin in apps/web/.env. Clear text secrets must never enter web builds.

The runtime image contains Node and system packages only. Never use a previous API release as the base. On an offline host with a verified matching nextlearn-runtime:24, set NL_USE_LOCAL_RUNTIME=1 to reuse just this base. ops/pack-images.sh packages fresh build outputs and production dependencies without sending the repository to Docker.

    ops/build-images.sh <tag>
    docker compose --env-file /srv/nextlearn/private/docker/compose.env -f ops/compose.yml config --quiet
    docker compose --env-file /srv/nextlearn/private/docker/compose.env -f ops/compose.yml up -d --wait --pull never
    ops/check-preview.sh

Before changing NL_TAG take coordinated database, Redis, storage and key backups. Keep the previous image pair. API startup applies migrations. Roll back to the prior tag only after verifying schema compatibility, otherwise restore the corresponding backups in isolation first. Do not start the legacy systemd stack beside the Compose deployment. For a new host use the fresh installation procedure below.

## Fresh installation on Linux x86_64

Build on a trusted host. Set VITE_API_URL and VITE_APP_URL to the same target HTTPS origin before building. Run the tests and use a unique tag. Do not copy preview databases or secrets. The release includes the web and API images. PostgreSQL with pgvector, Redis, RustFS and Caddy must be available locally or from a registry. A rehearsal uses only local images.

    ops/build-images.sh release1
    python3 ops/install.py --rehearse --domain learn.example.org --tag release1
    ops/export-release.sh release1 /mnt/releases/release1

Transfer the complete directory over a trusted channel. Verify its checksums against the trusted source. The target needs Python 3, Bash, curl, Docker Engine and Compose v2 with --wait support. Use a fresh machine, DNS pointing to that machine, available ports 80 and 443 and free loopback ports 23120, 25173 and 29100. Run from the transferred directory.

    sha256sum -c SHA256SUMS
    sudo docker load -i images.tar.gz
    sudo python3 install.py --tag "$(cat TAG)"
    sudo bash verify-release.sh /opt/nextlearn/private/compose.env https://learn.example.org /opt/nextlearn/private/compose.yml

The installer prompts for the exact hostname, admin email, initial password and confirmation. It creates private configuration, database roles, pgvector, the media bucket, migrations and one managing admin. It verifies storage and first login before starting the HTTPS gateway. No sample data is imported. Sign in, change the temporary password and complete identity settings. Configure mail, SMS and conferencing separately. Back up the entire private directory, encryption keys, database, cache and object volumes together. Test recovery away from production.

A rehearsal creates a random Compose project on an isolated network with temporary volumes and removes only that project on exit. It tests a duplicate bootstrap rejection. Certificate issuance and public ingress are checked only during a live installation. Existing projects and destination directories are refused. If installation is interrupted, keep the generated directory and inspect the named Compose project before recovery. Never use the fresh installer for an upgrade. For later upgrades use compose.yml and compose.env in the installed private directory.

## Rename preparation

Run python3 ops/brand-audit.py --details for tracked paths and line numbers. See [the compatibility plan](ops/rename-plan.md) before changing any identifiers.

## Email settings

Open Settings → Environments → Email delivery at /settings?tab=environments#mail. Configuration is per organization, protected by ENV_MANAGE. Server default uses EMAIL_ADAPTER. Disabled rejects sending. Saving either removes the custom credentials. SMTP requires a public hostname with IPv4, authenticated TLS on 465 or mandatory STARTTLS on 587, 2525 or 25. SES uses region and API credentials. Use an authorized sender identity.

Test connection checks SMTP authentication or SES quota access. Send test email requests delivery to the address entered in the form. Provider acceptance does not guarantee inbox delivery. Save explicitly to activate the configuration. Secrets are encrypted with the existing tenant secret service. Protect MASTER_KEY with the database backups. A saved secret can be retained when connection details are unchanged. Test email and real credentials are never required for CI.

## National identity

New users need a ten-digit Iranian national ID and a mobile number. Keep both as text in spreadsheets. CSV and XLSX import accepts `nationalId`, `phone`, `firstName`, `lastName`, `role`, optional `email`, optional `password`, `groups` and `language`. Import restores omitted leading zeros before checksum validation. Use an Iranian mobile number with or without the initial zero. A number is unique within its organization. Protect any file containing passwords and delete it securely after import. Only administrators can change the login number. Editing a public contact number does not change it.

The organization API takes `adminNationalId`, `adminPhone` and either `adminEmail` or `adminPassword`. Password sign-in accepts email or national ID in the existing `email` parameter. Existing accounts without an ID need administrator completion before sign-in, except the installation administrator.

The [Persian Tools checksum reference](https://persian-tools.js.org/functions/verifyIranianNationalId.html) describes the control digit. NextLearn accepts Persian, Arabic and Latin digits, requires all ten positions and rejects uniform sequences. This check cannot establish identity or ownership. Access to database backups and logs containing user search terms should be restricted.

## Initial password

Users may receive an initial password during account creation. Without one, accounts with an email address receive a password setup invitation through the configured mail transport. Accounts without email can use SMS when enabled.

## SMS and one-time links

Configure Kavenegar in Settings → Environments before onboarding mobile-only users. Both sign-in tabs remain visible regardless of Magic Link. SMS codes require an enabled key and an approved verification template. Codes expire in two minutes, allow five attempts and can be consumed once. With Magic Link on, existing accounts can request a link by SMS or configured email. SMS links expire after ten minutes. Unknown contacts do not create accounts. Administrators can set a password on creation or replace it in Users. Leaving it blank preserves the existing password. Replacing it revokes existing sessions. The installation administrator can still sign in without a mobile number.

## Role permissions

Open Users → Permissions matrix to compare grants for the current organization. Select a role, change its checkboxes and save. Restore defaults removes that role’s local customization. A user with several roles gets the union of their grants. Navigation follows the existing route requirements and enabled features. Public routes remain public.

Only administrators with user management access outside support mode may edit the matrix. The administrator role, core self-service access and privileged capabilities outside the selected role’s allowed set are locked. Content Creators have separate grants for creating and editing students and teachers. The directory grant is also required for editing. They can update names and email addresses of active single-role students and teachers, excluding directory-managed accounts. Role changes, group changes, archiving, deletion and password administration remain restricted. Trainers see only active single-role student names in Users. Mixed-role accounts are excluded from both limited directories. Teacher provisioning is independent of enabling live training. Trainers can view assigned courses. The trainer label is included in LiveKit credentials for assigned trainer hosts.

Saving replaces grants in one tenant-scoped transaction. The role stays a system role while its default rule set becomes tenant-owned. Both startup backfill and system role repair preserve tenant-owned grants. A reset opts back into future defaults. Existing access tokens for assigned users are invalidated after changes. Keep a database backup before rollout. Rolling back to a build without this policy can reintroduce revoked grants during startup.

## Users workflow

Use the same Users list, detail, Create and Import pages for every role. The API scopes rows, edits and role assignments per organization. Content creators (operators) can provision a single Student or Trainer role according to their grants, independently of live training. Group administration belongs in Groups. The Users table sorts multi-group accounts by their first alphabetical group name and breaks ties by user ID.

## Preview disk maintenance

The preview host runs the systemd timer in `ops/nextlearn-build-cache.timer` hourly. Its service prunes unused default-builder cache with a 2 GB cache target and a 5 GB free-space target. Check `systemctl list-timers nextlearn-build-cache.timer` and `df -h /` before large builds. Keep the current and previous working API/web pairs for rollback. Review older tagged images manually after checking backups. The timer never prunes tagged images or volumes.

## Release planning

Keep LiveKit. Add plugNmeet through a separate provider with independent enablement, credentials, capability discovery, class and webinar support, verified callbacks and reporting. Preserve the provider and external session ID for historical reports. Add other providers through the same contract later. Never move a running meeting automatically. The interactive installer is scheduled after the final component inventory, followed by clean-server installation and recovery tests.

## Conferencing

Use Settings → Environments → Live Training. LiveKit retains its existing URL, key and secret. plugNmeet requires a separate deployment with a public HTTPS origin, IPv4 connectivity, API key and secret. Allow embedding its web client from the LMS origin and permit WebRTC traffic. Avoid logging query strings on the conference server. The join URL contains a temporary bearer token.

Use Test plugNmeet to call the active rooms API without saving. Enable an engine and save. New sessions prefer the selected engine and can use the other configured, enabled engine when the preferred one is disabled or lacks credentials. Network failures do not silently create a second room. Disabling an engine blocks new joins and starts. End active sessions before changing credentials or origins. Previous remote files require the original server and valid credentials.

The webinar switch applies to new plugNmeet rooms. Moderators can present while viewers start with locked microphone, camera and screen sharing. Configure recording, telephony, streaming and AI services on the conferencing server before enabling them here. The options authorize features and do not provision external services.

Allow HTTPS POST requests to /api/live-training/plugnmeet/webhook on each tenant host. The server verifies signed events and matches both room and session IDs. Attendance depends on delivery of participant events. Missed events are not reconstructed automatically. Session reports list downloadable artifacts including analytics when the provider generates them. The recording and artifact lists are requested on demand.

Before production, test with a moderator and a student in separate browsers. Check permissions, reconnection, polls, ending the room from both sides, attendance durations, analytics and recording downloads. Confirm the remote server allows framing and the browser grants camera, microphone and screen sharing permissions.

## Kavenegar SMS

Open Settings → Environments → Kavenegar SMS at /settings?tab=environments#sms. Only administrators with ENV_MANAGE can manage these settings. Configure each organization independently. Enter its API key and optionally a sender line. Test connection reads the account credit in IRR without sending an SMS. Saving an empty key field keeps the existing key. Disable the service and select removal to erase the stored key. Keep API keys out of deployment logs, request recordings and frontend bundles. The provider includes credentials in API paths.

After saving and enabling the service, Send test SMS submits a fixed Persian message to one Iranian mobile number. It can incur charges. The test endpoint allows one attempt per organization per minute. A returned message ID indicates acceptance. It does not confirm delivery. Check the provider panel if the request times out before trying again.

For a future SMS login flow, configure the approved Kavenegar verification template name with a single %token placeholder. The server-side KavenegarService exposes sendText and sendVerificationCode for tenant-scoped calls. Verification uses the SMS channel and requires a compatible account and approved template. Confirm the template and fallback policy in Kavenegar before production. This adapter does not generate, store or validate codes. No SMS login or public sending endpoint is enabled.

Provider reference: https://kavenegar.com/rest.html
