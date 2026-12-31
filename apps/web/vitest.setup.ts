import "@testing-library/jest-dom";
import { transferableAbortController } from "node:util";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";

import { server } from "~/utils/mocks/node";
import "./app/utils/mocks/intersectionObserver.mock";

class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// React Router builds Node Request objects. jsdom signals belong to a different realm.
const nativeController = transferableAbortController();

beforeAll(() => {
  vi.stubGlobal("AbortController", nativeController.constructor);
  vi.stubGlobal("AbortSignal", nativeController.signal.constructor);
  server.listen();
  window.ResizeObserver = ResizeObserver;
  window.HTMLElement.prototype.hasPointerCapture = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  server.resetHandlers();
  cleanup();
});

afterAll(() => {
  server.close();
  vi.unstubAllGlobals();
});
