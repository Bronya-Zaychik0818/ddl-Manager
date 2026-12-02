<script setup lang="ts">
// 根据徽章 key 渲染对应的版画图标（currentColor 上色）
import { computed } from 'vue'
import NoviceBadge from './NoviceBadge.vue'
import LearnBadge from './LearnBadge.vue'
import AchieveBadge from './AchieveBadge.vue'
import StarBadge from './StarBadge.vue'
import FeaturedBadge from './FeaturedBadge.vue'
import OwnerBadge from './OwnerBadge.vue'

const props = defineProps<{
  badgeKey: string
  color?: string
}>()

const MAP: Record<string, unknown> = {
  novice: NoviceBadge,
  learn: LearnBadge,
  achieve: AchieveBadge,
  star: StarBadge,
  featured: FeaturedBadge,
  owner: OwnerBadge,
}

const comp = computed(() => MAP[props.badgeKey] ?? NoviceBadge)
</script>

<template>
  <component :is="comp" :color="color" />
</template>
