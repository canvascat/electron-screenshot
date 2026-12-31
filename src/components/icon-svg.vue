<template>
  <svg
    class="icon-svg"
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="name === 'text'">
      <path d="M4 7V4h16v3" />
      <path d="M12 4v16" />
      <path d="M9 20h6" />
    </template>
    <template v-else-if="name === 'rect'">
      <rect x="4" y="5" width="16" height="14" rx="1" />
    </template>
    <template v-else-if="name === 'ellipse'">
      <ellipse cx="12" cy="12" rx="8" ry="6" />
    </template>
    <template v-else-if="name === 'line'">
      <path d="M5 19L19 5" />
    </template>
    <template v-else-if="name === 'arrow'">
      <path d="M5 19L19 5" />
      <path d="M10 5h9v9" />
    </template>
    <template v-else-if="name === 'brush'">
      <path d="M12 19l7-7 3 3-7 7-3-3z" />
      <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
      <path d="M2 2l7.586 7.586" />
    </template>
    <template v-else-if="name === 'mosaic'">
      <rect x="3" y="3" width="6" height="6" fill="currentColor" stroke="none" />
      <rect x="15" y="3" width="6" height="6" fill="currentColor" stroke="none" />
      <rect x="9" y="9" width="6" height="6" fill="currentColor" stroke="none" />
      <rect x="3" y="15" width="6" height="6" fill="currentColor" stroke="none" />
      <rect x="15" y="15" width="6" height="6" fill="currentColor" stroke="none" />
    </template>
    <template v-else-if="name === 'undo'">
      <path d="M9 14L4 9l5-5" />
      <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
    </template>
    <template v-else-if="name === 'redo'">
      <path d="M15 14l5-5-5-5" />
      <path d="M4 20v-7a4 4 0 0 1 4-4h12" />
    </template>
    <template v-else-if="name === 'upload'">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </template>
    <template v-else-if="name === 'screen'">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </template>
    <template v-else-if="name === 'save'">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </template>
    <template v-else-if="name === 'cancel'">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </template>
    <template v-else-if="name === 'confirm'">
      <polyline points="20 6 9 17 4 12" />
    </template>
  </svg>
</template>

<script setup lang="ts">
defineProps<{
  name: string;
}>();
</script>

<style lang="scss" scoped>
.icon-svg {
  display: block;
  flex-shrink: 0;
}
</style>
