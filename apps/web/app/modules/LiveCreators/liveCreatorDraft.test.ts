import { describe, expect, it } from "vitest";

import { editAutomationDraft, projectAutomationDraft } from "./automationDraft";
import { excludedOperations, replayCreatorEvents } from "./liveCreatorDraft";
import { mergeLiveForm } from "./useLiveDraftForm";

import type { LiveCreatorItem, LiveCreatorSnapshot } from "./liveCreator.types";
import type { AutomationDefinition } from "@repo/shared";

const snapshot: LiveCreatorSnapshot = {
  sessionId: "session",
  actorId: "actor",
  domain: "automations",
  revision: 0,
  sequence: 0,
  status: "generating",
  brief: "",
  turns: [],
  items: [],
};
const capability = (id: string): LiveCreatorItem => ({
  kind: "automation",
  id,
  value: { name: id, levels: [] },
});
const emptyAutomation: AutomationDefinition = {
  name: "",
  description: "",
  workflow: { rootStepId: null, steps: [] },
};

describe("live draft projection", () => {
  it("deduplicates old events, restores from a snapshot on a gap or terminal event", () => {
    const live = { ...snapshot, sequence: 2, items: [capability("A")] };
    expect(
      replayCreatorEvents(live, [{ sequence: 2, revision: 1, type: "item.removed", itemId: "A" }]),
    ).toBe(live);
    expect(
      replayCreatorEvents(live, [{ sequence: 4, revision: 2, type: "item.removed", itemId: "A" }]),
    ).toBeUndefined();
    expect(
      replayCreatorEvents(live, [{ sequence: 3, revision: 2, type: "turn.completed" }]),
    ).toBeUndefined();
    expect(
      replayCreatorEvents(live, [{ sequence: 3, revision: 2, type: "item.removed", itemId: "A" }])
        ?.items,
    ).toEqual([]);
  });

  it("preserves typed fields and manual removals as AI adds requirements", () => {
    const first = { id: "first", name: "Level 1" },
      second = { id: "second", name: "Level 2" };
    expect(
      mergeLiveForm(
        { name: "", levels: [first, second] },
        { name: "My title", levels: [second] },
        {
          name: "AI title",
          levels: [first, { ...second, name: "Updated" }, { id: "added", name: "New" }],
        },
      ),
    ).toEqual({
      name: "My title",
      levels: [
        { ...second, name: "Updated" },
        { id: "added", name: "New" },
      ],
    });
  });

  it("removes dependent operations transitively and retains unrelated changes", () => {
    const list = [
      capability("cat"),
      { ...capability("skill"), dependencies: ["cat"] },
      { ...capability("job"), dependencies: ["skill"] },
      capability("unrelated"),
    ];
    expect([...excludedOperations(list, ["cat"])]).toEqual(["cat", "skill", "job"]);
  });

  it("renders a partial native workflow and emits only changed steps on manual edit", () => {
    const step: LiveCreatorItem = {
      id: "root",
      kind: "step",
      value: { type: "trigger", parentId: null, position: 0, config: { eventKind: "welcome" } },
    };
    const header: LiveCreatorItem = {
      id: "workflow",
      kind: "automation",
      value: { rootStepId: "root", name: "Welcome" },
    };
    const first = projectAutomationDraft(emptyAutomation, [header, step]);
    expect(first.workflow.rootStepId).toBe("root");
    expect(first.workflow.steps.map((entry) => entry.id)).toEqual(["root"]);
    const next = projectAutomationDraft(first, [
      {
        id: "condition",
        kind: "step",
        value: { parentId: "root", type: "condition", position: 0, config: { field: "group" } },
      },
    ]);
    expect(
      editAutomationDraft(first, next, [header, step], "workflow").items.map((item) => item.id),
    ).toEqual(["condition"]);
    expect(emptyAutomation.workflow.steps).toEqual([]);
  });
});
