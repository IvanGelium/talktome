<script setup vapor lang="ts">
import type { TabletopPing } from '@/features/tabletop/types/session'
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { TABLETOP_PING_LIFETIME_MS } from '@/features/tabletop/model/tabletopPings'

interface PingView {
  id: string
  x: number
  y: number
  arrow: boolean
  angle: number
  color: string
}

const layerRef = ref<HTMLElement | null>(null)
const width = ref(0)
const height = ref(0)
const nowMs = ref(performance.now())
const receivedAt = reactive(new Map<string, number>())
let raf = 0
let resizeObserver: ResizeObserver | null = null

const pings = computed(() => TtApp.state.session?.pings ?? [])
const activePings = computed<TabletopPing[]>(() => {
  const now = nowMs.value
  return pings.value.filter((ping) => {
    const received = receivedAt.get(ping.id)
    return received !== undefined && now - received < TABLETOP_PING_LIFETIME_MS
  })
})

function pingColor(ping: TabletopPing): string {
  const session = TtApp.state.session
  const slot = session?.playerSlots.find(item => item.peerId === ping.peerId)
  return slot?.color || '#ffd166'
}

const views = computed<PingView[]>(() => {
  const w = width.value
  const h = height.value
  if (w <= 0 || h <= 0)
    return []
  const camera = TtApp.camera
  const cos = Math.cos(camera.rotation)
  const sin = Math.sin(camera.rotation)
  return activePings.value.map((ping) => {
    const dx = ping.x - camera.x
    const dy = ping.y - camera.y
    const rotatedX = dx * cos - dy * sin
    const rotatedY = dx * sin + dy * cos
    const screenX = w * 0.5 + rotatedX * camera.zoom
    const screenY = h * 0.5 - rotatedY * camera.zoom
    const inside = screenX >= 0 && screenX <= w && screenY >= 0 && screenY <= h
    if (inside) {
      return {
        id: ping.id,
        x: screenX,
        y: screenY,
        arrow: false,
        angle: 0,
        color: pingColor(ping),
      }
    }

    const vx = screenX - w * 0.5
    const vy = screenY - h * 0.5
    const margin = 28
    const limitX = Math.max(1, w * 0.5 - margin)
    const limitY = Math.max(1, h * 0.5 - margin)
    const scale = Math.min(
      limitX / Math.max(0.0001, Math.abs(vx)),
      limitY / Math.max(0.0001, Math.abs(vy)),
    )
    return {
      id: ping.id,
      x: w * 0.5 + vx * scale,
      y: h * 0.5 + vy * scale,
      arrow: true,
      angle: Math.atan2(vy, vx) * 180 / Math.PI + 90,
      color: pingColor(ping),
    }
  })
})

function tick() {
  nowMs.value = performance.now()
  if (activePings.value.length > 0)
    raf = requestAnimationFrame(tick)
  else
    raf = 0
}

function ensureLoop() {
  nowMs.value = performance.now()
  if (raf === 0 && activePings.value.length > 0)
    raf = requestAnimationFrame(tick)
}

function measure() {
  const element = layerRef.value
  if (!element)
    return
  const rect = element.getBoundingClientRect()
  width.value = rect.width
  height.value = rect.height
}

watch(
  () => pings.value.map(ping => ping.id).join('|'),
  () => {
    const now = performance.now()
    const ids = new Set(pings.value.map(ping => ping.id))
    for (const id of [
      ...receivedAt.keys(),
    ]) {
      if (!ids.has(id))
        receivedAt.delete(id)
    }
    for (const ping of pings.value) {
      if (!receivedAt.has(ping.id))
        receivedAt.set(ping.id, now)
    }
    nowMs.value = now
    ensureLoop()
  },
  { immediate: true },
)

onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(measure)
    if (layerRef.value)
      resizeObserver.observe(layerRef.value)
  }
  ensureLoop()
})

onUnmounted(() => {
  if (raf)
    cancelAnimationFrame(raf)
  resizeObserver?.disconnect()
})
</script>

<template>
  <div ref="layerRef" class="ping-layer" aria-hidden="true">
    <div
      v-for="view in views"
      :key="view.id"
      class="ping"
      :class="{ 'ping--arrow': view.arrow }"
      :style="{
        'left': `${view.x}px`,
        'top': `${view.y}px`,
        '--ping-color': view.color,
        'transform': view.arrow
          ? `translate(-50%, -50%) rotate(${view.angle}deg)`
          : 'translate(-50%, -50%)',
      }"
    >
      <template v-if="view.arrow">
        <span class="ping-arrow" />
      </template>
      <template v-else>
        <span class="ping-ring ping-ring--outer" />
        <span class="ping-ring ping-ring--inner" />
        <span class="ping-dot" />
      </template>
    </div>
  </div>
</template>

<style scoped>
.ping-layer {
  position: absolute;
  inset: 0;
  z-index: 20;
  overflow: hidden;
  pointer-events: none;
}

.ping {
  position: absolute;
  width: 0;
  height: 0;
}

.ping-ring {
  position: absolute;
  left: 0;
  top: 0;
  border: 2px solid var(--ping-color);
  border-radius: 50%;
  animation: ping-ring 900ms ease-out infinite;
}

.ping-ring--outer {
  width: 46px;
  height: 46px;
  margin: -23px 0 0 -23px;
  animation-delay: 180ms;
}

.ping-ring--inner {
  width: 22px;
  height: 22px;
  margin: -11px 0 0 -11px;
  opacity: 0.9;
}

.ping-dot {
  position: absolute;
  left: -4px;
  top: -4px;
  width: 8px;
  height: 8px;
  background: var(--ping-color);
  border-radius: 50%;
  box-shadow: 0 0 8px var(--ping-color);
}

.ping-arrow {
  position: absolute;
  left: -14px;
  top: -14px;
  width: 28px;
  height: 28px;
  background: var(--ping-color);
  clip-path: polygon(50% 0, 100% 100%, 50% 78%, 0 100%);
  filter: drop-shadow(0 0 5px var(--ping-color));
  animation: ping-arrow-pulse 480ms ease-in-out infinite alternate;
}

@keyframes ping-ring {
  0% {
    opacity: 0.9;
    transform: scale(0.55);
  }

  70% {
    opacity: 0.35;
  }

  100% {
    opacity: 0;
    transform: scale(1.45);
  }
}

@keyframes ping-arrow-pulse {
  from {
    opacity: 0.65;
    scale: 0.84;
  }

  to {
    opacity: 1;
    scale: 1.05;
  }
}
</style>
