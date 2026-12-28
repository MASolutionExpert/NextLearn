import { createRequire } from "node:module";

// Publishing runs directly in Node, even before the API is compiled.
const apiRequire = createRequire(new URL("../../../apps/api/package.json", import.meta.url));

export function createGuideClient(options) {
  return apiRequire("@mentingo/guide-sdk").createGuideClient(options);
}
