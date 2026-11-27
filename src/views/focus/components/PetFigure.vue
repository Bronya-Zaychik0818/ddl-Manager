<script setup lang="ts">
// 根据宠物 key 渲染对应的版画形象（currentColor 上色）
import { computed } from 'vue'
import type { PetKey } from '../types'
import CatFigure from './CatFigure.vue'
import DogFigure from './DogFigure.vue'
import SealFigure from './SealFigure.vue'

const props = defineProps<{
  petKey: PetKey
  color?: string
}>()

const MAP: Record<PetKey, unknown> = {
  cat: CatFigure,
  dog: DogFigure,
  seal: SealFigure,
}

const comp = computed(() => MAP[props.petKey] ?? CatFigure)
</script>

<template>
  <component :is="comp" :color="color" />
</template>
