import type { createCompetenciesClient as ReferenceClient } from "@mentingo/competencies-sdk";
export type {
  ActorContext,
  CompetenciesCommand,
  CompetencyPage,
  CompetencyPageQuery,
  CompetencySubjectWorkspace,
  ConfigurationCommand,
  ConfigurationOperation,
  LearningFact,
  LearningFactScopes,
} from "@mentingo/competencies-sdk";

export const COMPETENCIES_ALLOWED_ATTACHMENT_CONTENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const COMPETENCIES_MAX_ATTACHMENT_BYTES = 4032 * 1024;
export const COMPETENCIES_MAX_SCOPE_SUBJECTS = 100;
export const COMPETENCIES_MAX_TRACKS_PER_PERSON = 5;
export const COMPETENCY_READINESS = {
  NO_TRACK: "no_track",
  MISSING: "missing",
  EXPIRING: "expiring",
  MET: "met",
} as const;
export const CONDITION_ASSESSMENT_REASONS = {
  MISSING: "missing",
  PENDING: "pending",
  EXPIRED: "expired",
  REVOKED: "revoked",
  INSUFFICIENT: "insufficient",
} as const;
export const CONDITION_KINDS = {
  COURSE: "course",
  DOCUMENT: "document",
  OBSERVATION: "observation",
} as const;
export const CONDITION_OVERRIDE_STATUSES = { MET: "met", AUTOMATIC: "automatic" } as const;
export const EVIDENCE_KINDS = {
  OBSERVATION: "observation",
  DOCUMENT: "document",
  RECOGNITION: "recognition",
} as const;
export const EVIDENCE_STATUSES = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  REVOKED: "revoked",
} as const;
export const LEARNING_FACT_OUTCOMES = {
  PASSED: "passed",
  FAILED: "failed",
  REVOKED: "revoked",
} as const;
export const REVIEW_DECISIONS = {
  APPROVED: "approved",
  REJECTED: "rejected",
  REVOKED: "revoked",
} as const;

export class CompetenciesApiError extends Error {
  constructor(
    readonly status: number,
    readonly operationId?: string,
    readonly reason?: string,
  ) {
    super("Competencies service request failed");
  }
}

// The type-only contract guards compatibility during migration. No SDK code runs here.
export const createCompetenciesClient: typeof ReferenceClient = ({
  baseURL,
  apiKey,
  tenantId,
  fetch: transport = fetch,
}) => {
  const root = new URL("/competencies/v1/", baseURL);
  async function send(path: string, data?: unknown) {
    const form = data instanceof FormData;
    const response = await transport(new URL(path, root).href, {
      method: data === undefined ? "GET" : "POST",
      headers: {
        authorization: "Bearer " + apiKey,
        "x-tenant-id": tenantId,
        ...(form ? {} : { "content-type": "application/json" }),
      },
      body: form ? data : JSON.stringify(data),
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      const safe = (v: unknown) =>
        typeof v === "string" && /^[A-Za-z0-9._:-]{1,128}$/.test(v) ? v : undefined;
      throw new CompetenciesApiError(
        response.status,
        safe(error?.operationId),
        safe(error?.reason),
      );
    }
    return response;
  }
  async function json<T>(path: string, data?: unknown): Promise<T> {
    return (await send(path, data)).json();
  }
  return {
    configuration: () => json("configuration"),
    summary: (actor) => json("summary", { actor }),
    categories: (actor, query) => json("categories", { ...query, actor }),
    catalog: (actor, query) => json("catalog", { ...query, actor }),
    tracks: (actor, query) => json("tracks", { ...query, actor }),
    people: (actor, query) => json("people", { ...query, actor }),
    matrix: (actor, query) => json("matrix", { ...query, actor }),
    subject: (actor, query) => json("subject", { ...query, actor }),
    reviews: (actor, query) => json("reviews", { ...query, actor }),
    documents: (actor, query) => json("documents", { ...query, actor }),
    syncPeople: (people) => json("people/sync", { people }),
    execute: (actor, command) => json("commands", { actor, command }),
    previewConfiguration: (actor, batch) => json("configuration/preview", { ...batch, actor }),
    configurationReceipt: (actor, batch) => json("configuration/receipt", { ...batch, actor }),
    applyConfiguration: (actor, batch) => json("configuration/apply", { ...batch, actor }),
    ingestFacts: (facts) => json("learning-facts", { facts }),
    reconcileFacts: (snapshot) => json("learning-facts/reconcile", snapshot),
    factScopes: (cursor, subjectIds) => {
      const params = new URLSearchParams();
      if (cursor) params.set("cursor", cursor);
      if (subjectIds?.length) params.set("subjectIds", subjectIds.join(","));
      return json("learning-facts/scopes" + (params.size ? "?" + params.toString() : ""));
    },
    uploadAttachment: (actor, metadata, bytes) => {
      if (bytes.byteLength > COMPETENCIES_MAX_ATTACHMENT_BYTES) throw new CompetenciesApiError(413);
      const form = new FormData();
      form.set("actor", JSON.stringify(actor));
      form.set("metadata", JSON.stringify(metadata));
      form.set(
        "file",
        new Blob([new Uint8Array(bytes)], { type: metadata.contentType }),
        metadata.name,
      );
      return json("attachments", form);
    },
    downloadAttachment: async (actor, id) => {
      const response = await send("attachments/" + encodeURIComponent(id) + "/download", { actor });
      if (!response.body) throw new CompetenciesApiError(502);
      return {
        body: response.body,
        contentType: response.headers.get("content-type") || "application/octet-stream",
        contentDisposition: response.headers.get("content-disposition") || "attachment",
      };
    },
  };
};
