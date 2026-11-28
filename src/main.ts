import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { useTaskStore } from './stores/task'
import './style.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// 启动时读取一次持久化任务；页面之后只通过 Store 访问数据
useTaskStore(pinia).initialize()

app.mount('#app')