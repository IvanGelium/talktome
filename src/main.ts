import type { VaporComponent } from 'vue'
import { createVaporApp } from 'vue'
import App from './App.vue'
import './assets/css/base.css'
import './assets/css/tabletop.css'

const app = createVaporApp(App as unknown as VaporComponent)

app.mount('#app')
