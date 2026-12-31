import { onMounted, onUnmounted } from "vue";

export interface ShortcutHandlers {
  onEscape?: () => void;
  onEnter?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onSave?: () => void;
  onCopyColor?: () => void;
  onArrowMove?: (dx: number, dy: number) => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

export function useShortcuts(handlers: ShortcutHandlers) {
  function onKeydown(e: KeyboardEvent) {
    if (isEditableElement(e.target)) return;

    const mod = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();

    if (e.key === "Escape") {
      e.preventDefault();
      handlers.onEscape?.();
      return;
    }

    if (e.key === "Enter" && !mod) {
      e.preventDefault();
      handlers.onEnter?.();
      return;
    }

    if (mod && key === "z") {
      e.preventDefault();
      if (e.shiftKey) {
        handlers.onRedo?.();
      } else {
        handlers.onUndo?.();
      }
      return;
    }

    if (mod && key === "y") {
      e.preventDefault();
      handlers.onRedo?.();
      return;
    }

    if (mod && key === "s") {
      e.preventDefault();
      handlers.onSave?.();
      return;
    }

    if (!mod && key === "c") {
      e.preventDefault();
      handlers.onCopyColor?.();
      return;
    }

    if (handlers.onArrowMove && e.key.startsWith("Arrow")) {
      const step = e.shiftKey ? 10 : 1;
      let dx = 0;
      let dy = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      if (dx !== 0 || dy !== 0) {
        e.preventDefault();
        handlers.onArrowMove(dx, dy);
      }
    }
  }

  onMounted(() => {
    window.addEventListener("keydown", onKeydown);
  });
  onUnmounted(() => {
    window.removeEventListener("keydown", onKeydown);
  });
}
