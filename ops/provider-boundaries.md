# NextLearn provider migration

## Runtime contracts

- The commercial course catalog has been retired without a replacement. Migration
  0295 removes its unused lineage table, built-in update automation and browse
  permission. It refuses to delete connected or historical records. Review any
  blocker on a restored backup before upgrading. Existing courses, course ZIP
  transfer, integration exports, events, and the archive entity map are retained.
- Help reads use an internal HTTP adapter. Without HELPDESK_API_URL the service
  is disabled. To use a compatible service set HELPDESK_ENABLED=true and give
  its HTTPS origin (loopback HTTP for local development). Set HELPDESK_APP_VERSION
  for builds without a known version. The public contract uses POST /api/v1/search,
  GET /api/v1/domains and GET /api/v1/tutorials/{key}. No publisher key or
  user cookies are forwarded. The optional HELPDESK_MEDIA_ORIGIN accepts an exact
  HTTPS origin with /{uuid}/playlist.m3u8 and /{uuid}/thumbnail.jpg. Existing
  CDN links keep working. The standalone publishing tool still uses a development SDK.
- Competency requests use the internal Fetch client at /competencies/v1/ with
  the tenant's configured COMPETENCIES_BASE_URL and scoped secret. The previous
  package provides compile-time types only. A compatible service is still required
  for competency features. Check tenant identity, pagination, multipart evidence,
  and error mapping before changing providers.
- The security training simulation connector remains optional and provider-specific.
  Preserve webhook verification and tenant isolation during any later replacement.
- Defer Luma and voice changes to the dedicated BYOK redesign. Preserve the
  super-admin access restriction. Do not mix provider changes with archive or
  identity migrations.

Run python3 ops/check-providers.py before builds. The pack step rejects retired
production SDKs. Validate upgrades on a restored database before deploying.
For each phase review touched Persian UI strings against actual behavior, check
RTL and Latin text, and preserve plural and interpolation variables.
See https://www.w3.org/TR/alreq/ and https://www.i18next.com/translation-function/interpolation.

## Optional read-only sources in Settings → Environment

The Competencies and Phishing simulations cards can also preview data from
independent services. They do not publish, import, schedule, or synchronize
records. The custom integration on each card retains its own settings.
No connection is enabled by default. Only ENV_MANAGE can read metadata or
update a connection. Test and save validates a read first. Refresh uses the
stored configuration only. Disconnect removes that tenant's saved credentials
from NextLearn. Revoke tokens separately at the provider.

- Moodle Competencies requires a public HTTPS site URL (including the installation
  subpath, port 443, public IPv4, no redirects), numeric competency framework ID
  and a dedicated web service token. Enable REST and grant only
  core_competency_list_competencies and the required framework read access.
  The connector posts to /webservice/rest/server.php. An empty result means
  that no visible records matched, and does not prove the framework exists.
  https://docs.moodle.org/en/Using_web_services
- Microsoft Defender for Office 365 Attack Simulation Training requires the
  appropriate Microsoft subscription, Entra tenant ID, application client ID
  (both GUIDs), client secret value, and administrator consent for the Graph
  application permission AttackSimulation.Read.All. The global cloud endpoints
  are fixed. The preview reads names and statuses from the first Graph page.
  https://learn.microsoft.com/en-us/graph/api/attacksimulationroot-list-simulations?view=graph-rest-1.0

Each preview shows at most 25 entries. Use organization-approved endpoints only.
Re-enter credentials to change settings. Rotate credentials at the provider and
save the new value here before revoking the old one.
