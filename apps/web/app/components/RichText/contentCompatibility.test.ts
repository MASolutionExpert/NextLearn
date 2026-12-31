import { Editor } from "@tiptap/core";
import { describe, expect, it, vi } from "vitest";

import { removeResourceNode } from "./extensions/utils/resourceNode";
import { baseEditorPlugins, contentViewerPlugins } from "./plugins";

describe("existing lesson content", () => {
  it("loads saved HTML silently and keeps the first user edit", () => {
    const onUpdate = vi.fn();
    const editor = new Editor({ extensions: baseEditorPlugins, onUpdate });
    try {
      editor.commands.setContent('<h2 id="start">آغاز</h2><p>درس</p>', { emitUpdate: false });
      expect(onUpdate).not.toHaveBeenCalled();
      expect(editor.getHTML()).toContain('id="start"');
      editor.commands.insertContentAt(1, "۱ ");
      expect(onUpdate).toHaveBeenCalledTimes(1);
      expect(editor.getText()).toContain("۱ آغاز");
    } finally {
      editor.destroy();
    }
  });

  it("keeps a table, a download link and Persian text in the read-only viewer", () => {
    const editor = new Editor({
      editable: false,
      extensions: contentViewerPlugins,
      content:
        '<table><tbody><tr><td><p><a href="https://example.org/course.pdf" download="course.pdf">جزوه</a></p></td></tr></tbody></table>',
    });
    try {
      const container = document.createElement("div");
      container.innerHTML = editor.getHTML();
      expect(container.children).toHaveLength(1);
      const link = container.querySelector("table td a");
      expect(link?.getAttribute("download")).toBe("course.pdf");
      expect(link?.textContent).toBe("جزوه");
      expect(editor.isEditable).toBe(false);
    } finally {
      editor.destroy();
    }
  });
});

it("does not delete neighboring content after a resource has detached", () => {
  const editor = new Editor({ extensions: baseEditorPlugins, content: "<p>Lesson</p>" });
  try {
    removeResourceNode({ editor, getPos: () => undefined, nodeSize: 1 });
    expect(editor.getText()).toBe("Lesson");
    editor.setEditable(false);
    removeResourceNode({ editor, getPos: () => 1, nodeSize: 1 });
    expect(editor.getText()).toBe("Lesson");
  } finally {
    editor.destroy();
  }
});
