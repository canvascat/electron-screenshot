<template>
  <textarea
    ref="textareaRef"
    v-model="draft"
    class="text-editor"
    :style="editorStyle"
    placeholder="输入文字"
    spellcheck="false"
    @mousedown.stop
    @pointerdown.stop
    @dblclick.stop
    @blur="handleCommit"
    @keydown.stop="handleKeydown"
  ></textarea>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import type { CaptureLayer, Point } from "src/type";

const props = defineProps<{
  position: Point;
  color: string;
  fontSize: number;
  bounds: CaptureLayer;
}>();

const emit = defineEmits<{
  commit: [text: string];
  cancel: [];
}>();

const textareaRef = ref<Nullable<HTMLTextAreaElement>>(null);
const draft = ref("");
let closed = false;

const editorStyle = computed(() => {
  const maxW = Math.max(80, props.bounds.x + props.bounds.w - props.position[0]);
  const maxH = Math.max(props.fontSize * 1.6, props.bounds.y + props.bounds.h - props.position[1]);
  return {
    left: `${props.position[0]}px`,
    top: `${props.position[1]}px`,
    color: props.color,
    fontSize: `${props.fontSize}px`,
    maxWidth: `${maxW}px`,
    maxHeight: `${maxH}px`,
  };
});

function handleCommit() {
  if (closed) return;
  closed = true;
  const text = draft.value.trimEnd();
  if (text.trim().length > 0) {
    emit("commit", text);
  } else {
    emit("cancel");
  }
}

function handleCancel() {
  if (closed) return;
  closed = true;
  emit("cancel");
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === "Escape") {
    e.preventDefault();
    handleCancel();
    return;
  }
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    e.preventDefault();
    handleCommit();
  }
}

onMounted(async () => {
  await nextTick();
  textareaRef.value?.focus();
});
</script>

<style lang="scss" scoped>
.text-editor {
  position: absolute;
  z-index: 4;
  min-width: 120px;
  min-height: 28px;
  padding: 2px 4px;
  margin: 0;
  line-height: 1.4;
  background: rgba(255, 255, 255, 0.78);
  border: 1px dashed #0ea5e9;
  border-radius: 2px;
  outline: none;
  resize: both;
  overflow: auto;
}
</style>
