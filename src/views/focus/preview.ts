// C 模块独立预览入口：不依赖 A 的路由 / App.vue。
// 将来 A 集成时，直接把 FocusView / BadgeWallView / FocusRecordView 挂到全局路由即可，本文件可删。
import { createApp, defineComponent, h, ref } from 'vue'
import FocusView from './FocusView.vue'
import BadgeWallView from './BadgeWallView.vue'
import FocusRecordView from './FocusRecordView.vue'

type Page = 'focus' | 'badges' | 'records'

const Preview = defineComponent({
  name: 'FocusModulePreview',
  setup() {
    const page = ref<Page>('focus')
    const back = () => { page.value = 'focus' }
    return () => {
      if (page.value === 'badges') {
        return h(BadgeWallView, { onBack: back })
      }
      if (page.value === 'records') {
        return h(FocusRecordView, { onBack: back })
      }
      return h(FocusView, {
        onOpenBadges: () => { page.value = 'badges' },
        onOpenRecords: () => { page.value = 'records' },
      })
    }
  },
})

createApp(Preview).mount('#app')
