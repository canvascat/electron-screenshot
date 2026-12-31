import { computed, shallowRef } from 'vue'
import type { ActionHistoryItem } from 'src/type'

export function createHistory() {
  const undoStack = shallowRef<ActionHistoryItem[]>([])
  const redoStack = shallowRef<ActionHistoryItem[]>([])

  const canUndo = computed(() => undoStack.value.length > 0)
  const canRedo = computed(() => redoStack.value.length > 0)

  function push(item: ActionHistoryItem) {
    undoStack.value = [...undoStack.value, item]
    if (redoStack.value.length > 0) {
      redoStack.value = []
    }
  }

  function undo(): Nullable<ActionHistoryItem> {
    if (undoStack.value.length === 0) return null
    const last = undoStack.value[undoStack.value.length - 1]
    undoStack.value = undoStack.value.slice(0, -1)
    redoStack.value = [...redoStack.value, last]
    return last
  }

  function redo(): Nullable<ActionHistoryItem> {
    if (redoStack.value.length === 0) return null
    const last = redoStack.value[redoStack.value.length - 1]
    redoStack.value = redoStack.value.slice(0, -1)
    undoStack.value = [...undoStack.value, last]
    return last
  }

  function pop(): Nullable<ActionHistoryItem> {
    if (undoStack.value.length === 0) return null
    const last = undoStack.value[undoStack.value.length - 1]
    undoStack.value = undoStack.value.slice(0, -1)
    return last
  }

  function clear() {
    undoStack.value = []
    redoStack.value = []
  }

  return {
    undoStack,
    redoStack,
    canUndo,
    canRedo,
    push,
    pop,
    undo,
    redo,
    clear,
  }
}

export const historyStore = createHistory()

export function useHistory() {
  return historyStore
}
