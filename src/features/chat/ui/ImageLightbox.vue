<script setup vapor lang="ts">
import { ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { t } from '@/i18n'

const imageUrl = defineModel<string | null>({ required: true })

const dialogRef = ref<HTMLDialogElement | null>(null)
const scale = ref(1)
const translate = ref({ x: 0, y: 0 })
const isDragging = ref(false)
let dragStart = { x: 0, y: 0 }

function resetTransform() {
  scale.value = 1
  translate.value = { x: 0, y: 0 }
  isDragging.value = false
}

watch(
  imageUrl,
  (url) => {
    const el = dialogRef.value
    if (!el)
      return

    resetTransform()

    if (url) {
      if (!el.open)
        el.showModal()
    }
    else if (el.open) {
      el.close()
    }
  },
  { flush: 'post' },
)

function close() {
  imageUrl.value = null
}

function onBackdropClick(e: MouseEvent) {
  // Не закрываем, если только что перетаскивали картинку
  if (e.target === dialogRef.value && scale.value === 1) {
    close()
  }
}

// Зум колесиком мыши (от 1x до 5x)
function onWheel(e: WheelEvent) {
  const delta = e.deltaY < 0
    ? 0.25
    : -0.25
  const nextScale = Math.min(5, Math.max(1, Number((scale.value + delta).toFixed(2))))

  if (nextScale === 1) {
    resetTransform()
  }
  else {
    scale.value = nextScale
  }
}

// Перетаскивание картинки мышкой при зуме > 1
function onPointerDown(e: PointerEvent) {
  if (scale.value <= 1)
    return
  e.preventDefault()
  isDragging.value = true
  dragStart = {
    x: e.clientX - translate.value.x,
    y: e.clientY - translate.value.y,
  }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  if (!isDragging.value)
    return
  translate.value = {
    x: e.clientX - dragStart.x,
    y: e.clientY - dragStart.y,
  }
}

function onPointerUp() {
  isDragging.value = false
}
</script>

<template>
  <dialog
    ref="dialogRef"
    class="lightbox"
    @close="close"
    @click="onBackdropClick"
    @wheel.prevent="onWheel"
  >
    <div v-if="imageUrl" class="lightbox__container">
      <div class="lightbox__toolbar">
        <span v-if="scale > 1" class="lightbox__zoom-badge" @click="resetTransform">
          {{ Math.round(scale * 100) }}%
        </span>
        <a
          :href="imageUrl"
          download="talktome-image.webp"
          class="lightbox__btn"
          :title="t('chat.download_picture')"
        >
          <AppIcon name="download" :size="18" />
        </a>
        <button
          type="button"
          class="lightbox__btn"
          :title="t('chat.close_esc')"
          @click="close"
        >
          <AppIcon name="x" :size="20" />
        </button>
      </div>

      <img
        :src="imageUrl"
        alt="fullsize"
        class="lightbox__img"
        :class="{
          'lightbox__img--zoomed': scale > 1,
          'lightbox__img--dragging': isDragging,
        }"
        :style="{
          transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
        }"
        @dblclick="scale > 1 ? resetTransform() : (scale = 2.5)"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
    </div>
  </dialog>
</template>

<style scoped>
.lightbox {
  padding: 0;
  border: none;
  background: transparent;
  width: 100vw;
  height: 100vh;
  max-width: 100vw;
  max-height: 100vh;
  margin: 0;
  overflow: hidden;
}

.lightbox::backdrop {
  background: rgba(15, 23, 36, 0.85);
  backdrop-filter: blur(6px);
}

.lightbox__container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.lightbox__toolbar {
  position: fixed;
  top: var(--space-md);
  right: var(--space-md);
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  z-index: 10;
}

.lightbox__zoom-badge {
  padding: 6px 12px;
  border-radius: var(--radius-full);
  border: 1px solid rgba(255, 255, 255, 0.16);
  background-color: rgba(24, 35, 52, 0.85);
  color: #ffffff;
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.lightbox__btn {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-full);
  border: 1px solid rgba(255, 255, 255, 0.16);
  background-color: rgba(24, 35, 52, 0.85);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.lightbox__btn:hover {
  background-color: var(--primary);
  transform: scale(1.06);
}

.lightbox__img {
  display: block;
  max-width: 90vw;
  max-height: 88vh;
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  object-fit: contain;
  user-select: none;
  touch-action: none;
  transition: transform 80ms ease-out;
}

.lightbox__img--zoomed {
  cursor: grab;
}

.lightbox__img--dragging {
  cursor: grabbing;
  transition: none;
}
</style>
