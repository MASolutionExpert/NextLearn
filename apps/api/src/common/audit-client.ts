import { AsyncLocalStorage } from "node:async_hooks";
import { isIP } from "node:net";

export type AuditClient = { ip: string | null; device: string | null };
export const auditClient = new AsyncLocalStorage<AuditClient | undefined>();

export function describeClient(address: string | undefined, agent = ""): AuditClient {
  const ip = address?.replace(/^::ffff:(?=\d+\.)/i, "");
  const ua = agent.slice(0, 512);
  const os = [/Android/, /iPhone|iPad|iPod/, /Windows/, /CrOS/, /Macintosh/, /Linux/].findIndex(
    (pattern) => pattern.test(ua),
  );
  const browser = [
    /Edg(?:iOS|A)?\//,
    /OPR\//,
    /SamsungBrowser\//,
    /Firefox|FxiOS/,
    /Chrome|CriOS/,
    /Safari/,
  ].findIndex((pattern) => pattern.test(ua));
  const device = [
    ["Android", "iOS / iPadOS", "Windows", "ChromeOS", "macOS", "Linux"][os],
    ["Edge", "Opera", "Samsung Internet", "Firefox", "Chrome", "Safari"][browser],
  ]
    .filter(Boolean)
    .join(" · ");
  return { ip: ip && isIP(ip) ? ip : null, device: device || null };
}

// Keep request details outside domain event handlers and schemas.
export function withAuditClient(payload: Record<string, unknown>) {
  const client = auditClient.getStore();
  const clean = { ...payload };
  delete clean.__nlAuditClient;
  return client ? { ...clean, __nlAuditClient: client } : clean;
}
