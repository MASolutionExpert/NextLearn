import type { LiveCreatorDomain } from "./liveCreator.types";
export function creatorSessionPath(
  domain: LiveCreatorDomain,
  sessionId: string,
  targetId?: string | null,
) {
  const params = new URLSearchParams({ creatorSessionId: sessionId });
  return "/admin/automations/" + (targetId ?? "new") + "?" + params;
}
