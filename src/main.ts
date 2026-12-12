import type { VaporComponent } from 'vue'
import { createVaporApp } from 'vue'
import App from './App.vue'
import './assets/css/base.css'

const app = createVaporApp(App as unknown as VaporComponent)

app.mount('#app')
