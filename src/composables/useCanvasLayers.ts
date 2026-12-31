import { ref, shallowRef } from "vue";
import type { ActionHistoryItem, CaptureLayer, PixelInfo } from "src/type";
import {
  createMosaicPatternCanvas,
  cropMergedCanvases,
  renderActionItem,
  renderBaseImage,
  setupHiDPICanvas,
} from "src/util/canvas";
import { rgbToHex } from "src/util/color";
import { DEFAULT_MOSAIC_BLOCK_SIZE } from "src/util/const";
import { clamp } from "src/util/util";

export function useCanvasLayers() {
  const baseCanvasRef = ref<Nullable<HTMLCanvasElement>>(null);
  const committedCanvasRef = ref<Nullable<HTMLCanvasElement>>(null);
  const draftCanvasRef = ref<Nullable<HTMLCanvasElement>>(null);
  const dpr = ref(window.devicePixelRatio || 1);
  const size = ref({ w: 0, h: 0 });

  let baseCtx: Nullable<CanvasRenderingContext2D> = null;
  let committedCtx: Nullable<CanvasRenderingContext2D> = null;
  let draftCtx: Nullable<CanvasRenderingContext2D> = null;

  /** 用于放大镜与取色器的合成快照（启用 willReadFrequently 减少 GPU 回读开销） */
  const compositeCanvasRef = shallowRef<Nullable<HTMLCanvasElement>>(null);
  let compositeCtx: Nullable<CanvasRenderingContext2D> = null;
  let compositeDirty = true;

  function ensureCompositeCanvas(): Nullable<HTMLCanvasElement> {
    const base = baseCanvasRef.value;
    const committed = committedCanvasRef.value;
    if (!base || !committed || size.value.w <= 0 || size.value.h <= 0) return null;

    if (!compositeCanvasRef.value) {
      compositeCanvasRef.value = document.createElement("canvas");
    }
    const comp = compositeCanvasRef.value;
    if (comp.width !== base.width || comp.height !== base.height) {
      comp.width = base.width;
      comp.height = base.height;
      compositeCtx = comp.getContext("2d", { willReadFrequently: true });
    } else if (!compositeCtx) {
      compositeCtx = comp.getContext("2d", { willReadFrequently: true });
    }
    if (compositeDirty && compositeCtx) {
      compositeCtx.clearRect(0, 0, comp.width, comp.height);
      compositeCtx.drawImage(base, 0, 0);
      compositeCtx.drawImage(committed, 0, 0);
      compositeDirty = false;
    }
    return comp;
  }

  function resize(
    width: number,
    height: number,
    image: HTMLImageElement,
    history: ReadonlyArray<ActionHistoryItem>,
  ) {
    dpr.value = window.devicePixelRatio || 1;
    size.value = { w: Math.max(0, Math.round(width)), h: Math.max(0, Math.round(height)) };

    if (baseCanvasRef.value) {
      baseCtx = setupHiDPICanvas(baseCanvasRef.value, size.value.w, size.value.h, dpr.value, {
        willReadFrequently: true,
      });
    }
    if (committedCanvasRef.value) {
      committedCtx = setupHiDPICanvas(
        committedCanvasRef.value,
        size.value.w,
        size.value.h,
        dpr.value,
      );
    }
    if (draftCanvasRef.value) {
      draftCtx = setupHiDPICanvas(draftCanvasRef.value, size.value.w, size.value.h, dpr.value);
    }

    redrawBase(image);
    rebuildCommitted(history);
  }

  function redrawBase(image: HTMLImageElement) {
    if (!baseCtx) return;
    renderBaseImage(baseCtx, image, size.value.w, size.value.h);
    compositeDirty = true;
  }

  function clearDraft() {
    if (!draftCtx) return;
    draftCtx.clearRect(0, 0, size.value.w, size.value.h);
  }

  /** 创建当前底图+已提交标注的马赛克纹理（保证多步马赛克互不干扰） */
  function createCurrentMosaicPattern(
    blockSize = DEFAULT_MOSAIC_BLOCK_SIZE,
  ): Nullable<HTMLCanvasElement> {
    const comp = ensureCompositeCanvas();
    if (!comp || size.value.w <= 0 || size.value.h <= 0) return null;
    return createMosaicPatternCanvas(comp, size.value.w, size.value.h, blockSize);
  }

  /** 实时预览当前草稿步骤（O(1) 仅清绘草稿层） */
  function renderDraft(item: Nullable<ActionHistoryItem>) {
    if (!draftCtx) return;
    draftCtx.clearRect(0, 0, size.value.w, size.value.h);
    if (!item) return;
    renderActionItem(draftCtx, item, size.value.w, size.value.h);
  }

  /** 将已完成的步骤增量合入已提交层（O(1)） */
  function commitItem(item: ActionHistoryItem) {
    if (!committedCtx) return;
    renderActionItem(committedCtx, item, size.value.w, size.value.h);
    clearDraft();
    compositeDirty = true;
  }

  /** 撤销/重做/尺寸变化时重建已提交层 */
  function rebuildCommitted(history: ReadonlyArray<ActionHistoryItem>) {
    if (!committedCtx) return;
    committedCtx.clearRect(0, 0, size.value.w, size.value.h);
    clearDraft();

    for (const item of history) {
      if (item.id === "MOSAIC") {
        const vp = item.mosaicViewport;
        if (!item.mosaicCanvas || !vp || vp.w !== size.value.w || vp.h !== size.value.h) {
          compositeDirty = true;
          const pattern = createCurrentMosaicPattern(item.attr?.mosaicSize);
          if (pattern) {
            item.mosaicCanvas = pattern;
            item.mosaicViewport = { w: size.value.w, h: size.value.h };
          }
        }
      }
      renderActionItem(committedCtx, item, size.value.w, size.value.h);
      compositeDirty = true;
    }

    compositeDirty = true;
    ensureCompositeCanvas();
  }

  /** 读取当前点像素颜色（RGB / HEX） */
  function samplePixel(x: number, y: number): PixelInfo {
    const comp = ensureCompositeCanvas();
    if (!comp || !compositeCtx || comp.width <= 0 || comp.height <= 0) {
      return { r: 0, g: 0, b: 0, rgbText: "0, 0, 0", hexText: "#000000" };
    }
    const px = clamp(Math.floor(x * dpr.value), 0, comp.width - 1);
    const py = clamp(Math.floor(y * dpr.value), 0, comp.height - 1);
    const data = compositeCtx.getImageData(px, py, 1, 1).data;
    const [r, g, b] = [data[0], data[1], data[2]];
    return {
      r,
      g,
      b,
      rgbText: `${r}, ${g}, ${b}`,
      hexText: rgbToHex(r, g, b),
    };
  }

  /** 按选区裁剪合并后的导出画布 */
  function exportSelection(rect: CaptureLayer): HTMLCanvasElement {
    const layers = [baseCanvasRef.value, committedCanvasRef.value].filter(
      (c): c is HTMLCanvasElement => Boolean(c),
    );
    return cropMergedCanvases(layers, rect, dpr.value);
  }

  function getCompositeCanvas(): Nullable<HTMLCanvasElement> {
    return ensureCompositeCanvas();
  }

  return {
    baseCanvasRef,
    committedCanvasRef,
    draftCanvasRef,
    dpr,
    size,
    resize,
    redrawBase,
    clearDraft,
    createCurrentMosaicPattern,
    renderDraft,
    commitItem,
    rebuildCommitted,
    samplePixel,
    exportSelection,
    getCompositeCanvas,
  };
}
