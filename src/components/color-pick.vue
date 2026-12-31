<template>
  <div ref="popperRef" class="color-picker flex-center">
    <div ref="hueRef" class="hue-bar"></div>
    <div class="color-svpanel__wrap flex-center">
      <div ref="svRef" class="color-svpanel flex-center" :style="{ backgroundColor: background }">
        <div class="color-svpanel__white"></div>
        <div class="color-svpanel__black"></div>
        <div class="sv__cursor" :style="{ transform: svTransform }"></div>
      </div>
    </div>
    <div class="hue__cursor" :style="{ transform: `translateX(81px) rotate(${hue}deg)` }"></div>
  </div>
</template>

<script setup lang="ts">
import { createPopper } from "@popperjs/core";
import type { Instance as PopperInstance } from "@popperjs/core";
import { computed, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import Color from "src/util/color";
import draggable from "src/util/draggable";

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    reference: Nullable<HTMLElement>;
    visibility?: boolean;
  }>(),
  {
    modelValue: "#ff0000",
    visibility: true,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const popperRef = ref<Nullable<HTMLElement>>(null);
const hueRef = ref<Nullable<HTMLElement>>(null);
const svRef = ref<Nullable<HTMLElement>>(null);
const svTransform = ref("");
const color = reactive(
  new Color({
    color: props.modelValue || "#ff0000",
  }),
);
const hue = ref(color.hue);

let popperInstance: Nullable<PopperInstance> = null;
let disposeHueDrag: Nullable<() => void> = null;
let disposeSvDrag: Nullable<() => void> = null;

const background = computed(() => `hsl(${color.hue}, 100%, 50%)`);

function handleHueDrag(evt: PointerEvent) {
  const el = hueRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const x0 = rect.left + rect.width / 2;
  const y0 = rect.top + rect.height / 2;
  const deg = Math.round((Math.atan2(evt.clientY - y0, evt.clientX - x0) * 180) / Math.PI);
  hue.value = deg < 0 ? deg + 360 : deg;
  color.update({ hue: hue.value });
}

function handleSvDrag(event: PointerEvent) {
  const el = svRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const top = Math.min(Math.max(0, event.clientY - rect.top), rect.height);
  const left = Math.min(Math.max(0, event.clientX - rect.left), rect.width);
  color.update({
    saturation: (left / rect.width) * 100,
    value: 100 - (top / rect.height) * 100,
  });
}

function updateSv() {
  const el = svRef.value;
  if (!el) return;
  const { clientWidth: width, clientHeight: height } = el;
  const left = (color.saturation * width) / 100;
  const top = ((100 - color.value) * height) / 100;
  svTransform.value = `translateX(${left - width / 2}px) translateY(${top - height / 2}px)`;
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

watch(
  () => props.modelValue,
  (val) => {
    if (val && val.toLowerCase() !== color.color.toLowerCase()) {
      color.fromString(val);
    }
  },
);

watch(
  () => color.color,
  (val) => {
    emit("update:modelValue", val);
  },
);

watch([() => color.value, () => color.saturation], updateSv);
watch(
  () => color.hue,
  (val) => {
    hue.value = val;
  },
);
watch([() => props.visibility, () => props.reference], initializePopper);

onMounted(() => {
  if (hueRef.value) {
    disposeHueDrag = draggable(hueRef.value, handleHueDrag);
  }
  if (svRef.value) {
    disposeSvDrag = draggable(svRef.value, handleSvDrag);
  }
  updateSv();
  initializePopper();
});

onUnmounted(() => {
  disposeHueDrag?.();
  disposeSvDrag?.();
  destroyPopper();
});

defineExpose({ popperRef });
</script>

<style lang="scss" scoped>
.flex-center {
  display: flex;
  align-items: center;
  justify-content: center;
}

.color-picker {
  width: 224px;
  height: 204px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background-color: #fff;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
  z-index: 6;
  user-select: none;

  .hue-bar {
    border: 1px solid #acacac;
    width: 180px;
    height: 180px;
    position: absolute;
    border-radius: 50%;
    background: conic-gradient(
      from 0.25turn at 50% 50%,
      red 0,
      #ff0 17%,
      #0f0 33%,
      #0ff 50%,
      #00f 67%,
      #f0f 83%,
      red
    );
  }
}

.color-svpanel__wrap {
  width: 140px;
  height: 140px;
  position: absolute;
  border-radius: 50%;
  background-color: #fff;
  border: 1px solid #acacac;
}

.color-svpanel {
  background-color: red;
  outline: 1px solid #acacac;
}

.color-svpanel,
.color-svpanel__white,
.color-svpanel__black {
  width: 98px;
  height: 98px;
  position: absolute;
}

.color-svpanel__white {
  background: linear-gradient(90deg, #fff, hsla(0, 0%, 100%, 0));
}

.color-svpanel__black {
  background: linear-gradient(0deg, #000, transparent);
}

.hue__cursor,
.sv__cursor {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  box-sizing: border-box;
  box-shadow:
    0 0 0 1.5px rgb(49, 46, 46),
    inset 0 0 1px 1px rgb(0 0 0 / 30%),
    0 0 1px 2px rgb(0 0 0 / 40%);
  position: absolute;
}

.hue__cursor {
  transform-origin: -77px center;
  transform: translateX(81px) rotate(0deg);
  pointer-events: none;
}
</style>
