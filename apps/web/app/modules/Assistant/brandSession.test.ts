import { afterEach, expect, it, vi } from "vitest";

import { readAssistantSelection, writeAssistantSelection } from "./useAssistantSession";

vi.mock("~/api/queries/assistant/useAssistantThread", () => ({ useAssistantThread: vi.fn() }));

const key = "nextlearn:assistant:last-thread:v1:origin:tenant:user";
const old = "mentingo:assistant:last-thread:v1:origin:tenant:user";
const id = "b9c68a93-4662-4ee0-92a1-1b32384fd2bf";

afterEach(() => window.sessionStorage.clear());

it("moves only the selection of the same actor and does not restore cleared entries", () => {
  window.sessionStorage.setItem(old, id);
  expect(readAssistantSelection(key + "2")).toBeNull();
  expect(readAssistantSelection(key)).toBe(id);
  expect(window.sessionStorage.getItem(old)).toBeNull();
  expect(window.sessionStorage.getItem(key)).toBe(id);
  writeAssistantSelection(key, null);
  expect(readAssistantSelection(key)).toBeNull();
});
