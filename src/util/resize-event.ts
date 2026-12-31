export type ResizableElement = HTMLElement & {
  __resizeListeners__?: Array<() => void>;
  __ro__?: ResizeObserver;
};

const resizeHandler = (entries: ResizeObserverEntry[]) => {
  for (const entry of entries) {
    const listeners = (entry.target as ResizableElement).__resizeListeners__;
    if (listeners?.length) {
      listeners.forEach((fn) => fn());
    }
  }
};

export const addResizeListener = (element: Nullable<ResizableElement>, fn: () => void): void => {
  if (!element) return;
  if (!element.__resizeListeners__) {
    element.__resizeListeners__ = [];
    element.__ro__ = new ResizeObserver(resizeHandler);
    element.__ro__.observe(element);
  }
  element.__resizeListeners__.push(fn);
};

export const removeResizeListener = (element: Nullable<ResizableElement>, fn: () => void): void => {
  const listeners = element?.__resizeListeners__;
  if (!element || !listeners) return;
  const index = listeners.indexOf(fn);
  if (index === -1) return;
  listeners.splice(index, 1);
  if (!listeners.length) {
    element.__ro__?.disconnect();
    delete element.__ro__;
    delete element.__resizeListeners__;
  }
};
