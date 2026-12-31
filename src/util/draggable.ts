import { rafThrottle } from "src/util/util";

type PointerEventListener = (event: PointerEvent) => void;

export interface DraggableOptions {
  drag?: PointerEventListener;
  start?: PointerEventListener;
  end?: PointerEventListener;
  all?: PointerEventListener;
}

export default function draggable(
  element: HTMLElement,
  listenerOrOptions: DraggableOptions | PointerEventListener,
): () => void {
  const options =
    typeof listenerOrOptions === "function" ? { all: listenerOrOptions } : listenerOrOptions;

  let activePointerId: Nullable<number> = null;

  const moveFn = rafThrottle((event: PointerEvent) => {
    if (activePointerId !== event.pointerId) return;
    (options.drag ?? options.all)?.(event);
  });

  const finish = (event?: PointerEvent) => {
    if (activePointerId === null) return;
    const pointerId = activePointerId;
    activePointerId = null;
    moveFn.cancel();
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    document.onselectstart = null;
    document.ondragstart = null;

    try {
      if (element.hasPointerCapture?.(pointerId)) {
        element.releasePointerCapture(pointerId);
      }
    } catch {
      // 忽略已释放的指针捕获异常
    }

    if (event) {
      (options.end ?? options.all)?.(event);
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (activePointerId !== event.pointerId) return;
    moveFn(event);
  };

  const onPointerUp = (event: PointerEvent) => {
    if (activePointerId !== event.pointerId) return;
    finish(event);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || activePointerId !== null) return;
    activePointerId = event.pointerId;
    try {
      element.setPointerCapture?.(event.pointerId);
    } catch {
      // 忽略不支持 pointer capture 的环境
    }
    document.onselectstart = () => false;
    document.ondragstart = () => false;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    (options.start ?? options.all)?.(event);
  };

  element.addEventListener("pointerdown", onPointerDown);

  return () => {
    finish();
    element.removeEventListener("pointerdown", onPointerDown);
  };
}
