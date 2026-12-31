<template>
  <textarea
    ref="textareaRef"
    v-model="draft"
    class="absolute z-4 m-0 min-h-[28px] min-w-[120px] resize overflow-auto rounded-[2px] border border-dashed border-sky-500 bg-white/78 px-1 py-0.5 leading-[1.4] outline-none"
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
