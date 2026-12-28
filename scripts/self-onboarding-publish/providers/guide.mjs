import { createRequire } from "node:module";
const axios = createRequire(new URL("../../../apps/api/package.json", import.meta.url))("axios");
export function createGuideClient({ baseURL, apiKey, timeoutMs = 15000, adapter }) {
  const url = new URL(baseURL);
  if (
    url.origin !== baseURL.replace(/\/$/, "") ||
    !apiKey?.trim() ||
    !(
      url.protocol === "https:" ||
      (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    )
  )
    throw new Error("Invalid publishing settings");
  const client = axios.create({
    baseURL: url.origin,
    timeout: timeoutMs,
    maxRedirects: 0,
    maxContentLength: 4194304,
    headers: { Authorization: "Bearer " + apiKey },
    ...(adapter ? { adapter } : {}),
  });
  const segment = (id) => {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(id)) throw new Error("Invalid resource ID");
    return id;
  };
  async function send(method, path, options = {}, data) {
    const { signal, expectedVersion, idempotencyKey } = options;
    const headers = {};
    if (expectedVersion !== undefined) {
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1)
        throw new Error("Invalid revision version");
      headers["If-Match"] = JSON.stringify(String(expectedVersion));
    }
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    try {
      return (await client.request({ method, url: "/api/v1/admin/" + path, headers, signal, data }))
        .data;
    } catch (error) {
      const status = error.response?.status;
      throw Object.assign(new Error("Guide request failed"), { status, code: error.code });
    }
  }
  const revision = (id) => "video-revisions/" + segment(id);
  const operation =
    (path, retry = false) =>
    (id, opts) =>
      send(retry ? "POST" : "GET", path + "/" + segment(id) + (retry ? "/retry" : ""), opts);
  return {
    publishing: {
      createRevision: (key, data, opts) =>
        send("POST", "tutorials/" + segment(key) + "/revisions", opts, data),
      getRevision: (id, opts) => send("GET", revision(id), opts),
      prepareMedia: (id, data, opts) => send("POST", revision(id) + "/media", opts, data),
      createUploadAuthorization: (id, opts) =>
        send("POST", revision(id) + "/upload-authorizations", opts),
      finalizeRevision: (id, opts) => send("POST", revision(id) + "/finalize", opts),
      publishRevision: (id, opts) => send("POST", revision(id) + "/publish", opts),
      getOperation: operation("operations"),
      retryOperation: operation("operations", true),
      getFinalizationOperation: operation("finalization-operations"),
      retryFinalizationOperation: operation("finalization-operations", true),
    },
  };
}
