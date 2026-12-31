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
      <button
        type="button"
        class="col-span-2 row-span-2 m-auto h-[26px] w-[26px] rounded border border-slate-300 p-0"
        :style="{ backgroundColor: color }"
        :title="`当前颜色 ${color}（点击展开拾色器）`"
        @click="togglePicker()"
      ></button>
      <button
        v-for="c in COLORS"
        :key="c"
        type="button"
        class="m-auto h-3 w-3 rounded-[2px] border border-black/15 p-0 outline-none transition-transform duration-150 hover:scale-120"
        :title="c"
        :style="{ backgroundColor: c }"
        @click="$emit('update:color', c)"
      ></button>
      <color-pick
        v-if="colorPickVisibility"
        v-model="refColor"
        v-click-outside="hide"
        :reference="popperRef"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { createPopper } from "@popperjs/core";
import type { Instance as PopperInstance } from "@popperjs/core";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { ClickOutside as vClickOutside } from "src/directives";
import { hsvFormatHex } from "src/util/color";
import { PRESET_FONT_SIZES, PRESET_MOSAIC_WIDTHS, PRESET_WIDTHS } from "src/util/const";
import { debounce } from "src/util/util";
import ColorPick from "./color-pick.vue";

const COLORS = [
  "#000000",
  ...Array.from({ length: 18 }, (_, i) => hsvFormatHex(20 * i)),
  "#ffffff",
];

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
const colorPickVisibility = ref(false);
let popperInstance: Nullable<PopperInstance> = null;

const widthOptions = computed(() => (props.isMosaic ? PRESET_MOSAIC_WIDTHS : PRESET_WIDTHS));

const refColor = computed({
  get: () => props.color ?? "#ff0000",
  set: (val) => emit("update:color", val),
});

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

function togglePicker(value = !colorPickVisibility.value) {
  colorPickVisibility.value = value;
}

const debouncedHide = debounce(() => {
  togglePicker(false);
}, 100);

function hide() {
  debouncedHide();
}

watch([() => props.visibility, () => props.reference], initializePopper);
watch(
  () => props.color,
  (val) => {
    if (val === undefined) colorPickVisibility.value = false;
  },
);

onMounted(() => {
  initializePopper();
});

onUnmounted(() => {
  debouncedHide.cancel();
  destroyPopper();
});

defineExpose({ popperRef });
</script>
