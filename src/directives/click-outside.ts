import type { ComponentPublicInstance, DirectiveBinding, ObjectDirective } from "vue";

type DocumentHandler = (mouseup: MouseEvent, mousedown: MouseEvent) => void;

type FlushListItem = {
  documentHandler: DocumentHandler;
  type: "down" | "up";
};

const nodeList = new Map<HTMLElement, FlushListItem>();

let startClick: Nullable<MouseEvent> = null;

document.addEventListener("mousedown", (e: MouseEvent) => {
  startClick = e;
  for (const { documentHandler, type } of nodeList.values()) {
    if (type === "down") documentHandler(e, startClick);
  }
});

document.addEventListener("mouseup", (e: MouseEvent) => {
  if (!startClick) return;
  for (const { documentHandler, type } of nodeList.values()) {
    if (type !== "down") documentHandler(e, startClick);
  }
  startClick = null;
});

function createDocumentHandler(el: HTMLElement, binding: DirectiveBinding): DocumentHandler {
  return (mouseup, mousedown) => {
    const instance = binding.instance as Nullable<
      ComponentPublicInstance<{
        popperRef?: Nullable<HTMLElement>;
      }>
    >;
    const popperRef = instance?.popperRef ?? null;
    const mouseUpTarget = mouseup.target as Node | null;
    const mouseDownTarget = mousedown.target as Node | null;

    if (!instance || !mouseUpTarget || !mouseDownTarget) return;
    if (el.contains(mouseUpTarget) || el.contains(mouseDownTarget) || el === mouseUpTarget) return;
    if (popperRef && (popperRef.contains(mouseUpTarget) || popperRef.contains(mouseDownTarget))) {
      return;
    }

    binding.value();
  };
}

function createFlushListItem(el: HTMLElement, binding: DirectiveBinding): FlushListItem {
  return {
    documentHandler: createDocumentHandler(el, binding),
    type: binding.arg === "down" ? "down" : "up",
  };
}

const ClickOutside: ObjectDirective<HTMLElement> = {
  beforeMount(el, binding) {
    nodeList.set(el, createFlushListItem(el, binding));
  },
  updated(el, binding) {
    nodeList.set(el, createFlushListItem(el, binding));
  },
  unmounted(el) {
    nodeList.delete(el);
  },
};

export default ClickOutside;
