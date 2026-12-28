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
  CDN links keep working. The publisher uses a local HTTP client with redirects disabled.
- Defer Luma and voice changes to the dedicated BYOK redesign. Preserve the
  super-admin access restriction. Do not mix provider changes with archive or
  identity migrations.

Run python3 ops/check-providers.py before builds. The pack step rejects retired
production SDKs. Validate upgrades on a restored database before deploying.
For each phase review touched Persian UI strings against actual behavior, check
RTL and Latin text, and preserve plural and interpolation variables.
See https://www.w3.org/TR/alreq/ and https://www.i18next.com/translation-function/interpolation.


## Optional training plugins retired

Migration 0296 removes the four retired permission grants and refuses to proceed
when plugin secrets exist. Archive and disconnect such integrations before
upgrading. No user, role, enrollment, result or certificate row is removed.
The integration learning-facts endpoint owns its schema independently.
The tutorial publisher now uses the API workspace HTTP dependency directly.
