// 本模块可独立挂载预览：若宿主 App 尚未安装 Pinia，则建一个局部实例。
// 不修改 main.ts / App.vue；将来 A 装了全局 Pinia 后，这段会自动让位。
import { createPinia, getActivePinia, setActivePinia } from 'pinia'

export function ensurePinia(): void {
  if (!getActivePinia()) {
    setActivePinia(createPinia())
  }
}
