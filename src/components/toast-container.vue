<template>
  <teleport to="body">
    <div
      class="pointer-events-none fixed top-5 left-1/2 z-[9999] flex -translate-x-1/2 flex-col items-center gap-2"
      aria-live="polite"
    >
      <transition-group name="toast">
        <div
          v-for="item in toasts"
          :key="item.id"
          class="pointer-events-auto cursor-pointer rounded-md px-4 py-2 text-[13px] text-white shadow-[0_6px_18px_rgba(0,0,0,0.22)]"
          :class="
            item.type === 'success'
              ? 'bg-green-600/92'
              : item.type === 'error'
                ? 'bg-red-600/92'
                : 'bg-slate-800/92'
          "
          @click="dismissToast(item.id)"
        >
          {{ item.message }}
        </div>
      </transition-group>
    </div>
  </teleport>
</template>

<script setup lang="ts">
import { useToast } from "src/composables/useToast";

const { toasts, dismissToast } = useToast();
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.2s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
