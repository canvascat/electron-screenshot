<template>
  <div
    class="pointer-events-none absolute z-6 w-[136px] rounded-md bg-slate-900/88 p-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.28)]"
    :style="wrapStyle"
  >
    <div
      class="relative mx-auto mb-1 h-[88px] w-[120px] overflow-hidden rounded-[3px] bg-slate-800"
    >
      <canvas
        ref="magnifierRef"
        class="block h-full w-full [image-rendering:pixelated]"
        :width="DW"
        :height="DH"
      ></canvas>
      <svg
        class="absolute inset-0 opacity-90"
        viewBox="0 0 120 88"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
      >
        <path d="M 1 1 H 119 V 87 H 1 Z" stroke="#38bdf8" stroke-width="1.5" />
        <path d="M 0 44 H 120" stroke="#38bdf8" stroke-width="1" />
        <path d="M 60 0 V 88" stroke="#38bdf8" stroke-width="1" />
      </svg>
    </div>
    <div class="text-center text-[11px] leading-[1.45] text-slate-50 tabular-nums">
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
