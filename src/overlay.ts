import type { VaporComponent } from 'vue'
import { createVaporApp } from 'vue'
import ScreenOverlayApp from '@/features/call/ui/ScreenOverlayApp.vue'

const app = createVaporApp(ScreenOverlayApp as unknown as VaporComponent)

app.mount('#app')
