import { describe, expect, it } from "vite-plus/test";
import { createHistory } from "src/composables/useHistory";

describe("useHistory", () => {
  it("supports push, undo, redo, and clears redo on new push", () => {
    const history = createHistory();
    expect(history.canUndo.value).toBe(false);
    expect(history.canRedo.value).toBe(false);
    expect(history.undo()).toBeNull();
    expect(history.redo()).toBeNull();

    const step1 = {
      id: "RECT" as const,
      path: [
        [0, 0],
        [10, 10],
      ] as [number, number][],
    };
    const step2 = {
      id: "LINE" as const,
      path: [
        [1, 1],
        [20, 20],
      ] as [number, number][],
    };
    const step3 = { id: "TEXT" as const, position: [5, 5] as [number, number], text: "hi" };

    history.push(step1);
    history.push(step2);
    expect(history.undoStack.value).toHaveLength(2);
    expect(history.canUndo.value).toBe(true);

    expect(history.undo()).toEqual(step2);
    expect(history.undoStack.value).toHaveLength(1);
    expect(history.redoStack.value).toHaveLength(1);
    expect(history.canRedo.value).toBe(true);

    expect(history.redo()).toEqual(step2);
    expect(history.undoStack.value).toHaveLength(2);
    expect(history.canRedo.value).toBe(false);

    history.undo();
    expect(history.canRedo.value).toBe(true);
    history.push(step3);
    expect(history.redoStack.value).toHaveLength(0);
    expect(history.canRedo.value).toBe(false);
    expect(history.undoStack.value).toEqual([step1, step3]);

    history.clear();
    expect(history.undoStack.value).toHaveLength(0);
    expect(history.redoStack.value).toHaveLength(0);
  });
});
