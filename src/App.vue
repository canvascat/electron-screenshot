<template>
  <div
    ref="wrapRef"
    class="wrapper"
    :class="cursorClass"
    @pointerdown="onPointerdownWrapper"
    @pointermove="onPointermoveWrapper"
    @pointerleave="onPointerleaveWrapper"
  >
    <div class="canvas-stage">
      <canvas ref="baseCanvasRef" class="stage-canvas stage-canvas--base"></canvas>
      <canvas ref="committedCanvasRef" class="stage-canvas"></canvas>
      <canvas ref="draftCanvasRef" class="stage-canvas"></canvas>
    </div>

    <!-- 四向遮罩层：避免 box-shadow: 0 0 0 9999px 在超宽屏漏光 -->
    <template v-if="hasSelection">
      <div class="mask-panel" :style="maskStyles.top"></div>
      <div class="mask-panel" :style="maskStyles.bottom"></div>
      <div class="mask-panel" :style="maskStyles.left"></div>
      <div class="mask-panel" :style="maskStyles.right"></div>
    </template>
    <div v-else class="mask-panel mask-panel--full"></div>

    <div
      v-if="hasSelection"
      class="capture-layer"
      :style="captureLayerStyle"
      @pointerdown.stop="onPointerdownCaptureLayer"
      @dblclick.stop="handleConfirmCopy"
    >
      <button
        v-for="p in RESIZE_POINTS"
        :key="p.position.join('-')"
        type="button"
        class="resize-point"
        :style="getResizePointStyle(p)"
        @pointerdown.prevent.stop="startResize($event, p)"
      ></button>
    </div>

    <TextEditor
      v-if="textEditing"
      :position="textEditing.position"
      :color="textEditing.color"
      :font-size="textEditing.fontSize"
      :bounds="captureLayer"
      @commit="commitTextEdit"
      @cancel="cancelTextEdit"
    />

    <InfoBox v-if="infoBoxVisible" :mouse-point="mousePoint" :canvas="compositeForInfo" :dpr="dpr">
      <p v-if="hasSelection">{{ Math.round(captureLayer.w) }} x {{ Math.round(captureLayer.h) }}</p>
      <p v-else>拖拽框选区域</p>
      <p>{{ pixelInfo.hexText.toUpperCase() }}</p>
      <p>RGB({{ pixelInfo.rgbText }})</p>
      <p class="info-tip">按 C 复制色值</p>
    </InfoBox>
  </div>

  <ToolBox
    :can-undo="history.canUndo.value"
    :can-redo="history.canRedo.value"
    @dispatch="handleToolCmd"
  />
  <ToastContainer />
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import InfoBox from "./components/info-box.vue";
import TextEditor from "./components/text-editor.vue";
import ToastContainer from "./components/toast-container.vue";
import ToolBox from "./components/tool-box.vue";
import { useCanvasLayers } from "./composables/useCanvasLayers";
import { useHistory } from "./composables/useHistory";
import { useShortcuts } from "./composables/useShortcuts";
import { showToast } from "./composables/useToast";
import {
  action,
  bound,
  captureLayer,
  drawBound,
  getToolById,
  imageSource,
  inited,
  resetCaptureState,
} from "./store";
import type {
  ActionHistoryItem,
  CaptureActionType,
  CmdActionType,
  PixelInfo,
  Point,
  ResizePoint,
  ResizePointPosition,
  ToolActionType,
} from "./type";
import { downloadCanvas, writeCanvasToClipboard } from "./util/canvas";
import {
  CAPTURE_ACTION_IDS,
  DEFAULT_COLOR,
  DEFAULT_FONT_SIZE,
  DEFAULT_MOSAIC_WIDTH,
  DEFAULT_WIDTH,
  MIN_BRUSH_POINT_DISTANCE,
  TOOL_ACTION_IDS,
} from "./util/const";
import {
  addResizeListener,
  loadLocalImage,
  loadScreenCaptureImage,
  removeResizeListener,
} from "./util/dom";
import {
  clampPointToRect,
  computeDrawBound,
  computeSelectionMove,
  computeSelectionResize,
  constrainPointWithShift,
} from "./util/geometry";
import { clamp, isPointEqual, pointDistance, rafThrottle } from "./util/util";

const RESIZE_POINTS: Array<ResizePoint> = [
  { position: ["top"], cursor: "ns-resize" },
  { position: ["bottom"], cursor: "ns-resize" },
  { position: ["left"], cursor: "ew-resize" },
  { position: ["right"], cursor: "ew-resize" },
  { position: ["top", "left"], cursor: "nwse-resize" },
  { position: ["bottom", "right"], cursor: "nwse-resize" },
  { position: ["top", "right"], cursor: "nesw-resize" },
  { position: ["bottom", "left"], cursor: "nesw-resize" },
];

const wrapRef = ref<Nullable<HTMLDivElement>>(null);
const mousePoint = ref<Nullable<Point>>(null);
const pixelInfo = ref<PixelInfo>({
  r: 0,
  g: 0,
  b: 0,
  rgbText: "0, 0, 0",
  hexText: "#000000",
});
const compositeForInfo = ref<Nullable<HTMLCanvasElement>>(null);

const textEditing = ref<Nullable<{ position: Point; color: string; fontSize: number }>>(null);

const history = useHistory();
const layers = useCanvasLayers();
const { baseCanvasRef, committedCanvasRef, draftCanvasRef, dpr } = layers;

let activePointerId: Nullable<number> = null;
let cursorDownPoint: Nullable<Point> = null;
let originCaptureLayer = { ...captureLayer };
let resizeMode: Array<ResizePointPosition> = [];
let activeResizeCursor = "";
let draftItem: Nullable<ActionHistoryItem> = null;

const hasSelection = computed(
  () => inited.value && (captureLayer.w > 0 || captureLayer.h > 0 || action.value === "CREATE"),
);

const infoBoxVisible = computed(
  () =>
    mousePoint.value !== null &&
    (!inited.value || (action.value !== null && ["CREATE", "RESIZE"].includes(action.value))),
);

const cursorClass = computed(() => {
  if (action.value === "CREATE") return "cursor-crosshair";
  if (action.value === "MOVE") return "cursor-move";
  if (action.value === "RESIZE" && activeResizeCursor) return `cursor-${activeResizeCursor}`;
  if (action.value === "TEXT") return "cursor-text";
  return "cursor-crosshair";
});

const captureLayerStyle = computed(() => ({
  left: `${captureLayer.x}px`,
  top: `${captureLayer.y}px`,
  width: `${captureLayer.w}px`,
  height: `${captureLayer.h}px`,
  cursor: action.value ? "crosshair" : "move",
}));

const maskStyles = computed(() => {
  const { x, y, w, h } = captureLayer;
  const vw = bound.x.max;
  const vh = bound.y.max;
  const rightX = x + w;
  const bottomY = y + h;
  return {
    top: { left: "0px", top: "0px", width: `${vw}px`, height: `${Math.max(0, y)}px` },
    bottom: {
      left: "0px",
      top: `${Math.max(0, bottomY)}px`,
      width: `${vw}px`,
      height: `${Math.max(0, vh - bottomY)}px`,
    },
    left: {
      left: "0px",
      top: `${Math.max(0, y)}px`,
      width: `${Math.max(0, x)}px`,
      height: `${Math.max(0, h)}px`,
    },
    right: {
      left: `${Math.max(0, rightX)}px`,
      top: `${Math.max(0, y)}px`,
      width: `${Math.max(0, vw - rightX)}px`,
      height: `${Math.max(0, h)}px`,
    },
  };
});

function getResizePointStyle(p: ResizePoint) {
  const style: Record<string, string> = { cursor: p.cursor };
  if (p.position.includes("top")) style.top = "-4px";
  else if (p.position.includes("bottom")) style.bottom = "-4px";
  else style.top = "calc(50% - 4px)";

  if (p.position.includes("left")) style.left = "-4px";
  else if (p.position.includes("right")) style.right = "-4px";
  else style.left = "calc(50% - 4px)";

  return style;
}

const updatePixelInfo = rafThrottle((point: Nullable<Point>) => {
  if (!point) return;
  compositeForInfo.value = layers.getCompositeCanvas();
  pixelInfo.value = layers.samplePixel(point[0], point[1]);
});

watch(mousePoint, (point) => {
  if (infoBoxVisible.value) {
    updatePixelInfo(point);
  }
});

const handleViewportResize = rafThrottle(() => {
  const el = wrapRef.value;
  if (!el) return;
  const width = el.clientWidth;
  const height = el.clientHeight;
  bound.x.max = width;
  bound.y.max = height;
  layers.resize(width, height, imageSource, history.undoStack.value);
  compositeForInfo.value = layers.getCompositeCanvas();
});

function syncDrawBound() {
  drawBound.value = computeDrawBound(history.undoStack.value);
}

function attachGlobalPointer(e: PointerEvent) {
  activePointerId = e.pointerId;
  cursorDownPoint = [e.clientX, e.clientY];
  mousePoint.value = [e.clientX, e.clientY];
  originCaptureLayer = { ...captureLayer };
  document.onselectstart = () => false;
  window.addEventListener("pointermove", onPointermoveWindow);
  window.addEventListener("pointerup", onPointerupWindow);
  window.addEventListener("pointercancel", onPointerupWindow);
}

function detachGlobalPointer() {
  activePointerId = null;
  cursorDownPoint = null;
  activeResizeCursor = "";
  document.onselectstart = null;
  window.removeEventListener("pointermove", onPointermoveWindow);
  window.removeEventListener("pointerup", onPointerupWindow);
  window.removeEventListener("pointercancel", onPointerupWindow);
}

function onPointerdownWrapper(e: PointerEvent) {
  if (e.button !== 0 || inited.value) return;
  inited.value = true;
  action.value = "CREATE";
  Object.assign(captureLayer, { x: e.clientX, y: e.clientY, w: 0, h: 0 });
  compositeForInfo.value = layers.getCompositeCanvas();
  attachGlobalPointer(e);
}

function onPointermoveWrapper(e: PointerEvent) {
  if (activePointerId !== null) return;
  mousePoint.value = [e.clientX, e.clientY];
}

function onPointerleaveWrapper() {
  if (activePointerId !== null) return;
  if (!inited.value) {
    mousePoint.value = null;
  }
}

function onPointerdownCaptureLayer(e: PointerEvent) {
  if (e.button !== 0) return;
  if (!action.value) {
    action.value = "MOVE";
    attachGlobalPointer(e);
    return;
  }

  if (action.value === "TEXT") {
    const toolAttr = getToolById("TEXT")?.attr;
    const pos = clampPointToRect([e.clientX, e.clientY], captureLayer);
    textEditing.value = {
      position: pos,
      color: toolAttr?.color ?? DEFAULT_COLOR,
      fontSize: toolAttr?.fontSize ?? DEFAULT_FONT_SIZE,
    };
    return;
  }

  if (TOOL_ACTION_IDS.includes(action.value as ToolActionType)) {
    const toolId = action.value as ToolActionType;
    const toolAttr = getToolById(toolId)?.attr;
    const startPoint = clampPointToRect([e.clientX, e.clientY], captureLayer);
    draftItem = {
      id: toolId,
      path: [startPoint],
      attr: toolAttr
        ? { ...toolAttr }
        : {
            color: DEFAULT_COLOR,
            width: toolId === "MOSAIC" ? DEFAULT_MOSAIC_WIDTH : DEFAULT_WIDTH,
          },
    };
    if (toolId === "MOSAIC") {
      const pattern = layers.createCurrentMosaicPattern(toolAttr?.mosaicSize);
      if (pattern) {
        draftItem.mosaicCanvas = pattern;
        draftItem.mosaicViewport = { w: layers.size.value.w, h: layers.size.value.h };
      }
      layers.renderDraft(draftItem);
    }
    attachGlobalPointer(e);
  }
}

function startResize(e: PointerEvent, { position, cursor }: ResizePoint) {
  if (e.button !== 0) return;
  action.value = "RESIZE";
  resizeMode = position;
  activeResizeCursor = cursor;
  compositeForInfo.value = layers.getCompositeCanvas();
  attachGlobalPointer(e);
}

function onPointermoveWindow(e: PointerEvent) {
  if (activePointerId !== e.pointerId || !cursorDownPoint || !action.value) return;
  const [x0, y0] = cursorDownPoint;
  const x1 = clamp(e.clientX, bound.x.min, bound.x.max);
  const y1 = clamp(e.clientY, bound.y.min, bound.y.max);
  const dx = x1 - x0;
  const dy = y1 - y0;
  mousePoint.value = [x1, y1];

  if (CAPTURE_ACTION_IDS.includes(action.value as CaptureActionType)) {
    switch (action.value as CaptureActionType) {
      case "CREATE": {
        const x = Math.min(x0, x1);
        const y = Math.min(y0, y1);
        const w = Math.min(Math.abs(dx), bound.x.max - x);
        const h = Math.min(Math.abs(dy), bound.y.max - y);
        Object.assign(captureLayer, { x, y, w, h });
        break;
      }
      case "MOVE": {
        const next = computeSelectionMove(originCaptureLayer, dx, dy, bound, drawBound.value);
        captureLayer.x = next.x;
        captureLayer.y = next.y;
        break;
      }
      case "RESIZE": {
        const next = computeSelectionResize(
          originCaptureLayer,
          resizeMode,
          [x1, y1],
          drawBound.value,
        );
        Object.assign(captureLayer, next);
        break;
      }
    }
    return;
  }

  if (draftItem && draftItem.path) {
    let targetPoint = clampPointToRect([x1, y1], captureLayer);
    const startPoint = draftItem.path[0];
    const lastPoint = draftItem.path[draftItem.path.length - 1];
    if (e.shiftKey) {
      targetPoint = clampPointToRect(
        constrainPointWithShift(startPoint, targetPoint, draftItem.id),
        captureLayer,
      );
    }
    if (isPointEqual(targetPoint, lastPoint)) return;

    if (draftItem.id === "BRUSH" || draftItem.id === "MOSAIC") {
      if (pointDistance(targetPoint, lastPoint) < MIN_BRUSH_POINT_DISTANCE) return;
      draftItem.path.push(targetPoint);
    } else {
      draftItem.path[1] = targetPoint;
    }
    layers.renderDraft(draftItem);
  }
}

function onPointerupWindow(e: PointerEvent) {
  if (activePointerId !== e.pointerId) return;
  const currentAction = action.value;
  detachGlobalPointer();

  if (currentAction && CAPTURE_ACTION_IDS.includes(currentAction as CaptureActionType)) {
    action.value = null;
    if (captureLayer.w < 2 || captureLayer.h < 2) {
      resetCaptureState();
    }
    return;
  }

  if (draftItem) {
    const validPath =
      draftItem.id === "MOSAIC"
        ? (draftItem.path?.length ?? 0) >= 1
        : (draftItem.path?.length ?? 0) >= 2;
    if (validPath) {
      history.push(draftItem);
      layers.commitItem(draftItem);
      syncDrawBound();
    } else {
      layers.clearDraft();
    }
    draftItem = null;
  }
}

function commitTextEdit(text: string) {
  if (!textEditing.value) return;
  const item: ActionHistoryItem = {
    id: "TEXT",
    position: textEditing.value.position,
    text,
    attr: {
      color: textEditing.value.color,
      fontSize: textEditing.value.fontSize,
    },
  };
  textEditing.value = null;
  history.push(item);
  layers.commitItem(item);
  syncDrawBound();
}

function cancelTextEdit() {
  textEditing.value = null;
}

function handleUndo() {
  if (!history.undo()) return;
  layers.rebuildCommitted(history.undoStack.value);
  syncDrawBound();
}

function handleRedo() {
  if (!history.redo()) return;
  layers.rebuildCommitted(history.undoStack.value);
  syncDrawBound();
}

function handleCancel() {
  textEditing.value = null;
  draftItem = null;
  layers.clearDraft();
  history.clear();
  layers.rebuildCommitted(history.undoStack.value);
  resetCaptureState();
}

async function handleSave() {
  if (!hasSelection.value) return;
  try {
    const cropped = layers.exportSelection(captureLayer);
    await downloadCanvas(cropped);
    showToast("图片已开始下载", "success");
  } catch (err) {
    showToast(err instanceof Error ? err.message : "保存失败", "error");
  }
}

async function handleConfirmCopy() {
  if (!hasSelection.value) return;
  try {
    const cropped = layers.exportSelection(captureLayer);
    await writeCanvasToClipboard(cropped);
    showToast("图片已复制到剪贴板", "success");
  } catch (err) {
    showToast(err instanceof Error ? err.message : "图片复制失败", "error");
  }
}

async function replaceBackdrop(loader: (img: HTMLImageElement) => Promise<HTMLImageElement>) {
  const oldSrc = imageSource.src;
  try {
    await loader(imageSource);
    history.clear();
    layers.clearDraft();
    layers.redrawBase(imageSource);
    layers.rebuildCommitted(history.undoStack.value);
    drawBound.value = null;
    action.value = null;
    textEditing.value = null;
    compositeForInfo.value = layers.getCompositeCanvas();
    if (oldSrc.startsWith("blob:")) {
      URL.revokeObjectURL(oldSrc);
    }
    showToast("底图已更新", "success");
  } catch (err) {
    if (err instanceof Error && err.message !== "已取消选择文件") {
      showToast(err.message || "更换底图失败", "error");
    }
  }
}

function handleToolCmd(cmd: CmdActionType) {
  switch (cmd) {
    case "RETURN":
      handleUndo();
      break;
    case "REDO":
      handleRedo();
      break;
    case "SAVE":
      void handleSave();
      break;
    case "CONFIRM":
      void handleConfirmCopy();
      break;
    case "CANCEL":
      handleCancel();
      break;
    case "USE_UPLOAD_FILE":
      void replaceBackdrop(loadLocalImage);
      break;
    case "USE_SCREEN_CAPTURE":
      void replaceBackdrop(loadScreenCaptureImage);
      break;
  }
}

useShortcuts({
  onEscape() {
    if (textEditing.value) {
      cancelTextEdit();
    } else if (action.value && TOOL_ACTION_IDS.includes(action.value as ToolActionType)) {
      action.value = null;
    } else if (inited.value) {
      handleCancel();
    }
  },
  onEnter() {
    if (hasSelection.value && !textEditing.value) {
      void handleConfirmCopy();
    }
  },
  onUndo: handleUndo,
  onRedo: handleRedo,
  onSave() {
    if (hasSelection.value) void handleSave();
  },
  async onCopyColor() {
    if (!mousePoint.value) return;
    const hex = pixelInfo.value.hexText.toUpperCase();
    try {
      await navigator.clipboard.writeText(hex);
      showToast(`已复制色值 ${hex}`, "success");
    } catch {
      showToast(`当前色值 ${hex}`, "info");
    }
  },
  onArrowMove(dx, dy) {
    if (!hasSelection.value) return;
    const next = computeSelectionMove(captureLayer, dx, dy, bound, drawBound.value);
    captureLayer.x = next.x;
    captureLayer.y = next.y;
  },
});

onMounted(() => {
  addResizeListener(wrapRef.value, handleViewportResize);
  handleViewportResize();
});

onUnmounted(() => {
  detachGlobalPointer();
  handleViewportResize.cancel();
  updatePixelInfo.cancel();
  removeResizeListener(wrapRef.value, handleViewportResize);
});
</script>

<style lang="scss" scoped>
.wrapper {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #eee;
  background-image:
    linear-gradient(45deg, #bbb 25%, transparent 0),
    linear-gradient(45deg, transparent 75%, #bbb 0),
    linear-gradient(45deg, #bbb 25%, transparent 0), linear-gradient(45deg, transparent 75%, #bbb 0);
  background-position:
    0 0,
    15px 15px,
    15px 15px,
    30px 30px;
  background-size: 30px 30px;

  &.cursor-crosshair {
    cursor: crosshair;
  }
  &.cursor-move {
    cursor: move;
  }
  &.cursor-text {
    cursor: text;
  }
  &.cursor-ns-resize {
    cursor: ns-resize;
  }
  &.cursor-ew-resize {
    cursor: ew-resize;
  }
  &.cursor-nwse-resize {
    cursor: nwse-resize;
  }
  &.cursor-nesw-resize {
    cursor: nesw-resize;
  }
}

.canvas-stage {
  position: absolute;
  inset: 0;
}

.stage-canvas {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;
}

.mask-panel {
  position: absolute;
  background-color: rgba(0, 0, 0, 0.42);
  pointer-events: none;
  z-index: 1;

  &--full {
    inset: 0;
  }
}

.capture-layer {
  position: absolute;
  z-index: 2;
  outline: 1px solid #38bdf8;
  touch-action: none;
}

.resize-point {
  position: absolute;
  width: 8px;
  height: 8px;
  padding: 0;
  border: 1px solid #fff;
  border-radius: 1px;
  background-color: #0ea5e9;
  z-index: 3;

  &:focus-visible {
    outline: 2px solid #0284c7;
    outline-offset: 1px;
  }
}

.info-tip {
  color: #94a3b8;
  font-size: 10px;
  margin-top: 2px;
}
</style>
