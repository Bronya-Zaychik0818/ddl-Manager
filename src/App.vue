<script setup lang="ts">
import DashboardView from './views/dashboard/DashboardView.vue'
import { createDemoData } from './views/dashboard/demoData'

// 共享 Store 尚未落地；入口只提供明确标记的演示数据。
const demo = createDemoData()
</script>

<template>
  <DashboardView :tasks="demo.tasks" :focus-sessions="demo.focusSessions" demo />
</template>
