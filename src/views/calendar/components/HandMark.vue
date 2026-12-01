<script setup lang="ts">
defineProps<{
  kind: 'complete' | 'overdue'
}>()
</script>

<template>
  <span
    class="hand-mark"
    :class="`hand-mark--${kind}`"
    :title="kind === 'complete' ? '当天任务已全部完成' : '当天有逾期未完成任务'"
  >
    <svg v-if="kind === 'complete'" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M5 17.2 12.2 24 27 7.5" />
      <path class="hand-mark__echo" d="M6 16.4 12.6 22.8 26.2 8.8" />
    </svg>
    <svg v-else viewBox="0 0 32 32" aria-hidden="true">
      <path d="M7 7.5 25.2 25" />
      <path d="M25 7 7.3 25.5" />
      <path class="hand-mark__echo" d="M8.2 6.8 24.2 24.4" />
    </svg>
    <span class="sr-only">
      {{ kind === 'complete' ? '当天任务已全部完成' : '当天有逾期未完成任务' }}
    </span>
  </span>
</template>

<style scoped>
.hand-mark {
  display: inline-flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  transform: rotate(-4deg);
}

.hand-mark svg {
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-width: 3.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.hand-mark--complete {
  color: #23864f;
}

.hand-mark--overdue {
  color: #cc4a3b;
}

.hand-mark__echo {
  opacity: 0.32;
  stroke-width: 1.4;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
