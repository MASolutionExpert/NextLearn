import axios, { type AxiosAdapter, type AxiosRequestConfig } from "axios";

import type {
  HelpdeskDomainsQuery,
  HelpdeskTutorialResponse,
} from "../../self-onboarding/schemas/self-onboarding.schema";

export const SearchQueryMode = { Keyword: "keyword", Hybrid: "hybrid" } as const;
export const SearchMode = {
  ...SearchQueryMode,
  KeywordFallback: "keyword_fallback",
  Browse: "browse",
} as const;

export type PublicTutorial = HelpdeskTutorialResponse;
export type GuideTutorialQuery = { language: string; appVersion: string; features?: string };
export type SearchRequest = {
  query: string;
  language: string;
  appVersion: string;
  features?: string[];
  mode?: (typeof SearchQueryMode)[keyof typeof SearchQueryMode];
  pageKey?: string;
  domain?: string;
  limit?: number;
};
export type GuideClientOptions = { baseURL: string; timeoutMs: number; adapter?: AxiosAdapter };
type Options = { signal: AbortSignal };

export class GuideApiError extends Error {
  constructor(
    readonly status: number,
    readonly retryAfter?: string,
    readonly retryable = status === 408 || status === 429 || status >= 500,
  ) {
    super("Tutorial service unavailable");
  }
}

/** Read-only public tutorial protocol. No publishing key or user credentials. */
export function createGuideClient({ baseURL, timeoutMs, adapter }: GuideClientOptions) {
  const http = axios.create({
    baseURL,
    timeout: timeoutMs,
    maxRedirects: 0,
    maxContentLength: 4 * 1024 * 1024,
    ...(adapter ? { adapter } : {}),
  });

  async function request(config: AxiosRequestConfig): Promise<unknown> {
    try {
      return (await http.request<unknown>(config)).data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        const retryAfter = error.response.headers["retry-after"];
        throw new GuideApiError(
          error.response.status,
          typeof retryAfter === "string" ? retryAfter : undefined,
        );
      }
      throw new GuideApiError(503);
    }
  }

  return {
    search: {
      query: (data: SearchRequest, { signal }: Options) =>
        request({ url: "/api/v1/search", method: "post", data, signal }),
    },
    tutorials: {
      get: (key: string, params: GuideTutorialQuery, { signal }: Options) =>
        request({ url: "/api/v1/tutorials/" + encodeURIComponent(key), params, signal }),
      domains: (params: HelpdeskDomainsQuery, { signal }: Options) =>
        request({ url: "/api/v1/domains", params, signal }),
    },
  };
}
