<template>
  <div ref="popperRef" class="style-box">
    <div v-if="width !== undefined" class="group">
      <button
        v-for="w in widthOptions"
        :key="w"
        type="button"
        class="width__button"
        :class="{ active: w === width }"
        :style="{ '--size-dot': `${Math.min(w + 2, 16)}px` }"
        :title="`粗细 ${w}px`"
        @click="$emit('update:width', w)"
      ></button>
    </div>

    <div v-if="fontSize !== undefined" class="group font-size-group">
      <button
        v-for="size in PRESET_FONT_SIZES"
        :key="size"
        type="button"
        class="font-size__button"
        :class="{ active: size === fontSize }"
        :title="`字号 ${size}px`"
        @click="$emit('update:fontSize', size)"
      >
        {{ size }}
      </button>
    </div>

    <div v-if="color !== undefined" class="color-box">
      <button
        type="button"
        class="select-color"
        :style="{ backgroundColor: color }"
        :title="`当前颜色 ${color}（点击展开拾色器）`"
        @click="togglePicker()"
      ></button>
      <button
        v-for="c in COLORS"
        :key="c"
        type="button"
        class="color__button"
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

<style lang="scss" scoped>
.style-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background-color: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);
  padding: 4px 8px;
  z-index: 5;
  user-select: none;
  cursor: default;
}

.group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.width__button {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  background-color: transparent;
  border: 1px solid transparent;
  border-radius: 4px;
  outline: 0;

  &::after {
    content: "";
    border-radius: 50%;
    background-color: #475569;
    width: var(--size-dot);
    height: var(--size-dot);
  }

  &:hover {
    background-color: #f1f5f9;
    border-color: #cbd5e1;
  }

  &.active {
    background-color: #e0f2fe;
    border-color: #38bdf8;
  }
}

.font-size__button {
  min-width: 26px;
  height: 24px;
  padding: 0 4px;
  font-size: 12px;
  color: #334155;
  background-color: transparent;
  border: 1px solid transparent;
  border-radius: 4px;

  &:hover {
    background-color: #f1f5f9;
    border-color: #cbd5e1;
  }

  &.active {
    color: #0284c7;
    background-color: #e0f2fe;
    border-color: #38bdf8;
  }
}

.color-box {
  display: grid;
  grid-template-columns: repeat(12, 16px);
  width: 192px;
  height: 32px;
}

.select-color {
  grid-column: 1 / span 2;
  grid-row: 1 / span 2;
  width: 26px;
  height: 26px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  margin: auto;
  padding: 0;
}

.color__button {
  width: 12px;
  height: 12px;
  border: 1px solid rgba(0, 0, 0, 0.15);
  padding: 0;
  margin: auto;
  outline: 0;
  border-radius: 2px;
  transition: transform 0.12s ease;

  &:hover {
    transform: scale(1.2);
  }
}
</style>
