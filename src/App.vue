<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import { createDemoData } from './views/dashboard/demoData'

const demo = createDemoData()
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <span class="app-brand">DDL Manager</span>
      <nav class="app-nav">
        <RouterLink to="/tasks">任务</RouterLink>
        <RouterLink to="/calendar">日历</RouterLink>
        <RouterLink to="/focus">专注</RouterLink>
        <RouterLink to="/dashboard">统计</RouterLink>
      </nav>
    </header>

    <main class="app-main">
      <RouterView v-slot="{ Component, route }">
        <component
          :is="Component"
          v-bind="route.path === '/dashboard' ? { tasks: demo.tasks, focusSessions: demo.focusSessions, demo: true } : {}"
        />
      </RouterView>
    </main>
  </div>
</template>
