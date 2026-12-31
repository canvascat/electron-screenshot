<template>
  <div ref="toolBoxRef" class="tool-box" :style="toolBoxStyle">
    <button
      v-for="t in TOOL_ACTIONS"
      :key="t.id"
      type="button"
      class="tool-item"
      :class="{ active: action === t.id }"
      :title="t.label"
      @click="handleUpdateTool(t.id)"
    >
      <IconSvg :name="t.icon" />
    </button>

    <div class="tool-divider"></div>

    <button
      v-for="cmd in OPT_ACTIONS"
      :key="cmd.id"
      type="button"
      class="tool-item"
      :class="{
        'is-confirm': cmd.id === 'CONFIRM',
        'is-cancel': cmd.id === 'CANCEL',
      }"
      :title="cmd.label"
      :disabled="isDisabled(cmd.id)"
      @click="handleExecCmd(cmd.id)"
    >
      <IconSvg :name="cmd.icon" />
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
import IconSvg from "./icon-svg.vue";
import StyleBox from "./style-box.vue";

const OFFSET = 6;

const OPT_ACTIONS: Array<CmdAction> = [
  { icon: "undo", label: "撤销 (Cmd/Ctrl + Z)", id: "RETURN" },
  { icon: "redo", label: "重做 (Cmd/Ctrl + Shift + Z)", id: "REDO" },
  { icon: "upload", label: "更换底图（本地文件）", id: "USE_UPLOAD_FILE" },
  { icon: "screen", label: "更换底图（屏幕快照）", id: "USE_SCREEN_CAPTURE" },
  { icon: "save", label: "保存图片 (Cmd/Ctrl + S)", id: "SAVE" },
  { icon: "cancel", label: "取消 (Esc)", id: "CANCEL" },
  { icon: "confirm", label: "确定并复制 (Enter)", id: "CONFIRM" },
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

<style lang="scss" scoped>
.tool-box {
  display: flex;
  align-items: center;
  gap: 2px;
  background-color: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.16);
  position: absolute;
  height: 36px;
  padding: 0 6px;
  z-index: 5;
  user-select: none;
  cursor: default;
}

.tool-item {
  height: 26px;
  width: 26px;
  padding: 0;
  color: #334155;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
  border-radius: 4px;
  border: 1px solid transparent;
  background-color: transparent;
  outline: 0;

  &:hover:not(:disabled) {
    background-color: #f1f5f9;
    border-color: #cbd5e1;
  }

  &.active {
    color: #0284c7;
    background-color: #e0f2fe;
    border-color: #38bdf8;
  }

  &.is-confirm:hover:not(:disabled) {
    color: #16a34a;
    background-color: #dcfce7;
    border-color: #86efac;
  }

  &.is-cancel:hover:not(:disabled) {
    color: #dc2626;
    background-color: #fee2e2;
    border-color: #fca5a5;
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
}

.tool-divider {
  height: 20px;
  width: 1px;
  background-color: #cbd5e1;
  margin: 0 4px;
}
</style>
