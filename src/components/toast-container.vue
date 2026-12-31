<template>
  <teleport to="body">
    <div class="toast-container" aria-live="polite">
      <transition-group name="toast">
        <div
          v-for="item in toasts"
          :key="item.id"
          class="toast-item"
          :class="`is-${item.type}`"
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

<style lang="scss" scoped>
.toast-container {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.toast-item {
  pointer-events: auto;
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 13px;
  color: #fff;
  background-color: rgba(30, 41, 59, 0.92);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.22);
  cursor: pointer;

  &.is-success {
    background-color: rgba(22, 163, 74, 0.92);
  }

  &.is-error {
    background-color: rgba(220, 38, 38, 0.92);
  }
}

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
