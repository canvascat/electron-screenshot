<template>
  <div class="capture-info__wrap" :style="wrapStyle">
    <div class="capture-info__view">
      <canvas ref="magnifierRef" :width="DW" :height="DH"></canvas>
      <svg viewBox="0 0 120 88" xmlns="http://www.w3.org/2000/svg" fill="none">
        <path d="M 1 1 H 119 V 87 H 1 Z" stroke="#38bdf8" stroke-width="1.5" />
        <path d="M 0 44 H 120" stroke="#38bdf8" stroke-width="1" />
        <path d="M 60 0 V 88" stroke="#38bdf8" stroke-width="1" />
      </svg>
    </div>
    <div class="capture-info__p">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import { bound } from "src/store";
import type { Point } from "src/type";
import { rafThrottle } from "src/util/util";

const WIDTH = 136;
const HEIGHT = 148;
const OFFSET = { X: 14, Y: 14 };
const ZOOM_FACTOR = 4;
const DW = 120;
const DH = 88;
const SW = DW / ZOOM_FACTOR;
const SH = DH / ZOOM_FACTOR;

const props = defineProps<{
  mousePoint: Nullable<Point>;
  canvas: Nullable<HTMLCanvasElement>;
  dpr: number;
}>();

const magnifierRef = ref<Nullable<HTMLCanvasElement>>(null);

const wrapStyle = computed(() => {
  if (!props.mousePoint) return { visibility: "hidden" as const };
  const [x, y] = props.mousePoint;
  const left =
    x + OFFSET.X + WIDTH > bound.x.max ? Math.max(0, x - WIDTH - OFFSET.X) : x + OFFSET.X;
  const top =
    y + OFFSET.Y + HEIGHT > bound.y.max ? Math.max(0, y - HEIGHT - OFFSET.Y) : y + OFFSET.Y;
  return {
    left: `${left}px`,
    top: `${top}px`,
  };
});

const drawMagnifier = rafThrottle((point: Nullable<Point>) => {
  const target = magnifierRef.value;
  const src = props.canvas;
  if (!point || !target || !src) return;
  const ctx = target.getContext("2d");
  if (!ctx) return;

  const [x, y] = point;
  const scale = props.dpr || 1;
  const sx = (x - SW / 2) * scale;
  const sy = (y - SH / 2) * scale;
  const sw = SW * scale;
  const sh = SH * scale;

  ctx.clearRect(0, 0, DW, DH);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, DW, DH);
});

watch(
  () => [props.mousePoint, props.canvas, props.dpr] as const,
  ([point]) => {
    drawMagnifier(point);
  },
  { immediate: true },
);

onUnmounted(() => {
  drawMagnifier.cancel();
});
</script>

<style lang="scss" scoped>
.capture-info__wrap {
  width: 136px;
  padding: 6px;
  border-radius: 6px;
  background-color: rgba(15, 23, 42, 0.88);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
  position: absolute;
  z-index: 6;
  pointer-events: none;
}

.capture-info__view {
  width: 120px;
  height: 88px;
  margin: 0 auto 4px;
  position: relative;
  overflow: hidden;
  border-radius: 3px;
  background: #1e293b;

  > canvas {
    width: 100%;
    height: 100%;
    display: block;
    image-rendering: pixelated;
  }

  > svg {
    position: absolute;
    inset: 0;
    opacity: 0.9;
  }
}

.capture-info__p {
  color: #f8fafc;
  font-size: 11px;
  line-height: 1.45;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
</style>
