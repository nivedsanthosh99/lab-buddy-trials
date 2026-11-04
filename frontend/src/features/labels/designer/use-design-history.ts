import { useCallback, useState } from "react";

import type { LabelElement } from "@/api/types";

/**
 * The elements being designed, with undo and redo. A drag is one step:
 * call `beginChange` when it starts, then `changeWithoutHistory` as it moves.
 */
export function useDesignHistory(initialElements: LabelElement[]) {
  const [elements, setElements] = useState(initialElements);
  const [undoStack, setUndoStack] = useState<LabelElement[][]>([]);
  const [redoStack, setRedoStack] = useState<LabelElement[][]>([]);

  const beginChange = useCallback(() => {
    setUndoStack((stack) => [...stack.slice(-99), elements]);
    setRedoStack([]);
  }, [elements]);

  const change = useCallback(
    (nextElements: LabelElement[]) => {
      setUndoStack((stack) => [...stack.slice(-99), elements]);
      setRedoStack([]);
      setElements(nextElements);
    },
    [elements],
  );

  const undo = useCallback(() => {
    const previous = undoStack.at(-1);
    if (!previous) return;
    setUndoStack(undoStack.slice(0, -1));
    setRedoStack([...redoStack, elements]);
    setElements(previous);
  }, [undoStack, redoStack, elements]);

  const redo = useCallback(() => {
    const next = redoStack.at(-1);
    if (!next) return;
    setRedoStack(redoStack.slice(0, -1));
    setUndoStack([...undoStack, elements]);
    setElements(next);
  }, [undoStack, redoStack, elements]);

  const reset = useCallback((freshElements: LabelElement[]) => {
    setElements(freshElements);
    setUndoStack([]);
    setRedoStack([]);
  }, []);

  return {
    elements, change, beginChange, changeWithoutHistory: setElements, undo, redo, reset,
    canUndo: undoStack.length > 0, canRedo: redoStack.length > 0,
  };
}
