<template>
  <div
    ref="toolBoxRef"
    class="absolute z-5 flex h-9 cursor-default select-none items-center gap-0.5 rounded-md border border-slate-200 bg-white px-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.16)]"
    :style="toolBoxStyle"
  >
    <button
      v-for="t in TOOL_ACTIONS"
      :key="t.id"
      type="button"
      class="flex h-[26px] w-[26px] items-center justify-center rounded border p-0 outline-none transition-colors duration-150"
      :class="
        action === t.id
          ? 'border-sky-400 bg-sky-100 text-sky-600'
          : 'border-transparent bg-transparent text-slate-700 hover:border-slate-300 hover:bg-slate-100'
      "
      :title="t.label"
      @click="handleUpdateTool(t.id)"
    >
      <span :class="t.icon" class="block shrink-0 text-base" aria-hidden="true"></span>
    </button>

    <div class="mx-1 h-5 w-px bg-slate-300"></div>

    <button
      v-for="cmd in OPT_ACTIONS"
      :key="cmd.id"
      type="button"
      class="flex h-[26px] w-[26px] items-center justify-center rounded border border-transparent bg-transparent p-0 text-slate-700 outline-none transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-35"
      :class="
        cmd.id === 'CONFIRM'
          ? 'hover:enabled:border-green-300 hover:enabled:bg-green-100 hover:enabled:text-green-600'
          : cmd.id === 'CANCEL'
            ? 'hover:enabled:border-red-300 hover:enabled:bg-red-100 hover:enabled:text-red-600'
            : 'hover:enabled:border-slate-300 hover:enabled:bg-slate-100'
      "
      :title="cmd.label"
      :disabled="isDisabled(cmd.id)"
      @click="handleExecCmd(cmd.id)"
    >
      <span :class="cmd.icon" class="block shrink-0 text-base" aria-hidden="true"></span>
    </button>
  </div>

  <StyleBox
    v-if="showStyleBox && currentTool?.attr"
    v-model:color="currentTool.attr.color"
    v-model:width="currentTool.attr.width"
    v-model:font-size="currentTool.attr.fontSize"
    :is-mosaic="currentTool.id === 'MOSAIC'"
    :reference="toolBoxRef"
    :visibility="showStyleBox"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import { action, bound, captureLayer, inited, TOOL_ACTIONS } from "src/store";
import type { CmdAction, CmdActionType, ToolActionType } from "src/type";
import { addResizeListener, removeResizeListener } from "src/util/dom";
import { clamp, rafThrottle } from "src/util/util";
import StyleBox from "./style-box.vue";

const OFFSET = 6;

const OPT_ACTIONS: Array<CmdAction> = [
  { icon: "i-lucide-undo-2", label: "撤销 (Cmd/Ctrl + Z)", id: "RETURN" },
  { icon: "i-lucide-redo-2", label: "重做 (Cmd/Ctrl + Shift + Z)", id: "REDO" },
  { icon: "i-lucide-upload", label: "更换底图（本地文件）", id: "USE_UPLOAD_FILE" },
  { icon: "i-lucide-monitor", label: "更换底图（屏幕快照）", id: "USE_SCREEN_CAPTURE" },
  { icon: "i-lucide-download", label: "保存图片 (Cmd/Ctrl + S)", id: "SAVE" },
  { icon: "i-lucide-x", label: "取消 (Esc)", id: "CANCEL" },
  { icon: "i-lucide-check", label: "确定并复制 (Enter)", id: "CONFIRM" },
];

const props = defineProps<{
  canUndo: boolean;
  canRedo: boolean;
}>();

const emit = defineEmits<{
  dispatch: [cmd: CmdActionType];
}>();

const toolBoxRef = ref<Nullable<HTMLDivElement>>(null);
const clientRect = reactive({ w: 0, h: 0 });

const visible = computed(() => inited.value && action.value !== "CREATE" && captureLayer.w > 0);

const toolBoxStyle = computed(() => {
  if (!visible.value) {
    return { visibility: "hidden" as const, left: "-9999px", top: "-9999px" };
  }
  const { x, y, w, h } = captureLayer;
  const maxLeft = Math.max(bound.x.min + OFFSET, bound.x.max - clientRect.w - OFFSET);
  const left = clamp(x + w - clientRect.w, bound.x.min + OFFSET, maxLeft);

  let top = y + h + OFFSET;
  if (top + clientRect.h + OFFSET > bound.y.max) {
    const above = y - clientRect.h - OFFSET;
    if (above >= bound.y.min + OFFSET) {
      top = above;
    } else {
      // 选区接近全屏时停靠在选区内部右下角，确保工具栏始终可见
      top = Math.max(bound.y.min + OFFSET, y + h - clientRect.h - OFFSET);
    }
  }

  return {
    left: `${left}px`,
    top: `${top}px`,
  };
});

const currentTool = computed(() => TOOL_ACTIONS.find(({ id }) => id === action.value));
const showStyleBox = computed(() => visible.value && Boolean(currentTool.value?.attr));

function isDisabled(id: CmdActionType): boolean {
  if (id === "RETURN") return !props.canUndo;
  if (id === "REDO") return !props.canRedo;
  return false;
}

const updateClientRect = rafThrottle(() => {
  if (!toolBoxRef.value) return;
  const rect = toolBoxRef.value.getBoundingClientRect();
  clientRect.w = rect.width;
  clientRect.h = rect.height;
});

function handleUpdateTool(tool: ToolActionType) {
  action.value = action.value === tool ? null : tool;
}

function handleExecCmd(cmd: CmdActionType) {
  emit("dispatch", cmd);
}

onMounted(() => {
  addResizeListener(toolBoxRef.value, updateClientRect);
  updateClientRect();
});

onUnmounted(() => {
  updateClientRect.cancel();
  removeResizeListener(toolBoxRef.value, updateClientRect);
});
</script>
