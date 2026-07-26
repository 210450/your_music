import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'

// 产品视觉固定为“江南乐府”的月白雾青主题，避免页面挂载前闪现
// 浏览器上一次保存的深色外观。
document.documentElement.dataset.musicTheme = '浅色'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.mount('#app')
