<template>
  <div
    ref="popperRef"
    class="z-5 flex cursor-default select-none items-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-1 shadow-[0_4px_14px_rgba(0,0,0,0.14)]"
  >
    <div v-if="width !== undefined" class="flex items-center gap-1">
      <button
        v-for="w in widthOptions"
        :key="w"
        type="button"
        class="flex h-6 w-6 items-center justify-center rounded border p-0 outline-none"
        :class="
          w === width
            ? 'border-sky-400 bg-sky-100'
            : 'border-transparent bg-transparent hover:border-slate-300 hover:bg-slate-100'
        "
        :title="`粗细 ${w}px`"
        @click="$emit('update:width', w)"
      >
        <span
          class="block rounded-full bg-slate-600"
          :style="{
            width: `${Math.min(w + 2, 16)}px`,
            height: `${Math.min(w + 2, 16)}px`,
          }"
        ></span>
      </button>
    </div>

    <div v-if="fontSize !== undefined" class="flex items-center gap-1">
      <button
        v-for="size in PRESET_FONT_SIZES"
        :key="size"
        type="button"
        class="h-6 min-w-[26px] rounded border px-1 text-xs"
        :class="
          size === fontSize
            ? 'border-sky-400 bg-sky-100 text-sky-600'
            : 'border-transparent bg-transparent text-slate-700 hover:border-slate-300 hover:bg-slate-100'
        "
        :title="`字号 ${size}px`"
        @click="$emit('update:fontSize', size)"
      >
        {{ size }}
      </button>
    </div>

    <div v-if="color !== undefined" class="grid h-8 w-48 grid-cols-[repeat(12,16px)]">
      <label
        class="relative col-span-2 row-span-2 m-auto block h-[26px] w-[26px] cursor-pointer overflow-hidden rounded border border-slate-300"
        :style="{ backgroundColor: normalizedColor }"
        :title="`当前颜色 ${normalizedColor}（点击打开系统拾色器）`"
      >
        <input
          type="color"
          class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          :value="normalizedColor"
          aria-label="自定义颜色"
          @input="handleColorInput"
        />
      </label>
      <button
        v-for="c in COLORS"
        :key="c"
        type="button"
        class="m-auto h-3 w-3 rounded-[2px] border border-black/15 p-0 outline-none transition-transform duration-150 hover:scale-120"
        :title="c"
        :style="{ backgroundColor: c }"
        @click="$emit('update:color', c)"
      ></button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { createPopper } from "@popperjs/core";
import type { Instance as PopperInstance } from "@popperjs/core";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { hsvFormatHex } from "src/util/color";
import { PRESET_FONT_SIZES, PRESET_MOSAIC_WIDTHS, PRESET_WIDTHS } from "src/util/const";

const COLORS = [
  "#000000",
  ...Array.from({ length: 18 }, (_, i) => hsvFormatHex(20 * i)),
  "#ffffff",
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const props = withDefaults(
  defineProps<{
    reference: Nullable<HTMLElement>;
    visibility?: boolean;
    color?: string;
    width?: number;
    fontSize?: number;
    isMosaic?: boolean;
  }>(),
  {
    visibility: true,
    isMosaic: false,
  },
);

const emit = defineEmits<{
  "update:color": [value: string];
  "update:width": [value: number];
  "update:fontSize": [value: number];
}>();

const popperRef = ref<RefElement>(null);
let popperInstance: Nullable<PopperInstance> = null;

const widthOptions = computed(() => (props.isMosaic ? PRESET_MOSAIC_WIDTHS : PRESET_WIDTHS));

const normalizedColor = computed(() =>
  props.color && HEX_COLOR_RE.test(props.color) ? props.color : "#ff0000",
);

function handleColorInput(event: Event) {
  emit("update:color", (event.target as HTMLInputElement).value);
}

function destroyPopper() {
  popperInstance?.destroy();
  popperInstance = null;
}

function initializePopper() {
  destroyPopper();
  if (!props.visibility || !props.reference || !popperRef.value) return;
  popperInstance = createPopper(props.reference, popperRef.value, {
    placement: "bottom-start",
    modifiers: [
      {
        name: "offset",
        options: { offset: [0, 6] },
      },
      {
        name: "flip",
        options: { fallbackPlacements: ["top-start", "bottom-end", "top-end"] },
      },
      {
        name: "preventOverflow",
        options: { padding: 8 },
      },
    ],
  });
}

watch([() => props.visibility, () => props.reference], initializePopper);

onMounted(() => {
  initializePopper();
});

onUnmounted(() => {
  destroyPopper();
});

defineExpose({ popperRef });
</script>
