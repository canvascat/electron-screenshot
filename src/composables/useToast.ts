import { ref } from "vue";
import type { ToastItem, ToastType } from "src/type";

const MAX_TOASTS = 3;
const toasts = ref<ToastItem[]>([]);
let nextId = 1;

export function showToast(message: string, type: ToastType = "info", duration = 2200) {
  const id = nextId++;
  toasts.value = [...toasts.value.slice(-(MAX_TOASTS - 1)), { id, message, type }];

  if (duration > 0) {
    setTimeout(() => {
      dismissToast(id);
    }, duration);
  }
  return id;
}

export function dismissToast(id: number) {
  toasts.value = toasts.value.filter((item) => item.id !== id);
}

export function useToast() {
  return {
    toasts,
    showToast,
    dismissToast,
  };
}
