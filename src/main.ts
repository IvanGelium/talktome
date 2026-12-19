import type { VaporComponent } from 'vue'
import { createVaporApp } from 'vue'
import App from './App.vue'
import { initializeI18n } from './i18n'
import './assets/css/base.css'
import './assets/css/tabletop.css'

async function bootstrap() {
  try {
    await initializeI18n()
  }
  finally {
    const app = createVaporApp(App as unknown as VaporComponent)
    app.mount('#app')
  }
}

void bootstrap()
