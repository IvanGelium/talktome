<script setup vapor lang="ts">
import type { ScreenAnnotationPacket } from '@/types/call'
import { onMounted, onUnmounted, ref } from 'vue'
import { broadcastLocalScreenAnnotation, subscribeScreenAnnotation } from '@/features/call/screenAnnotations'
import { t } from '@/i18n'
import { sendScreenAnnotation } from '@/services/rtc'

const props = defineProps<{
  sharerId?: string | null
  videoElement?: HTMLVideoElement | null
  readonly?: boolean
}>()

const FADE_DURATION_MS = 6000
const MIN_DIAMETER = 1
const MAX_DIAMETER = 64
const PENCIL_COLOR = '#ff3b30'

interface StrokePoint {
  x: number
  y: number
}

interface AnnotationStroke {
  id: string
  pointerId: number | null
  points: StrokePoint[]
  startedAt: number
  startedAtEpoch: number
  diameter: number
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
const diameter = ref(6)
const sizeBadgeVisible = ref(false)

let ctx: CanvasRenderingContext2D | null = null
let cssWidth = 0
let cssHeight = 0
let rafId: number | null = null
let observer: ResizeObserver | null = null
let sizeBadgeTimer: number | null = null
let activePointerId: number | null = null
let activeStroke: AnnotationStroke | null = null
const strokes: AnnotationStroke[] = []
let unsubscribeScreenAnnotation: (() => void) | null = null
let outgoingStroke: AnnotationStroke | null = null
let outgoingSentPoints = 0
let outgoingTimer: number | null = null

function contentRect(): { left: number, top: number, width: number, height: number } {
  const video = props.videoElement
  if (video && video.videoWidth > 0 && video.videoHeight > 0 && cssWidth > 0 && cssHeight > 0) {
    const scale = Math.min(cssWidth / video.videoWidth, cssHeight / video.videoHeight)
    const width = video.videoWidth * scale
    const height = video.videoHeight * scale
    return {
      left: (cssWidth - width) * 0.5,
      top: (cssHeight - height) * 0.5,
      width,
      height,
    }
  }
  return {
    left: 0,
    top: 0,
    width: cssWidth,
    height: cssHeight,
  }
}

function drawFrame(now: number): void {
  const context = ctx
  if (!context || cssWidth <= 0 || cssHeight <= 0)
    return

  context.clearRect(0, 0, cssWidth, cssHeight)
  const content = contentRect()
  context.save()
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.strokeStyle = PENCIL_COLOR
  context.fillStyle = PENCIL_COLOR

  for (const stroke of strokes) {
    const alpha = 1 - (now - stroke.startedAt) / FADE_DURATION_MS
    if (alpha <= 0)
      continue
    const points = stroke.points
    if (points.length === 0)
      continue
    context.globalAlpha = Math.min(1, alpha)
    context.lineWidth = stroke.diameter
    if (points.length === 1) {
      const point = points[0]!
      context.beginPath()
      context.arc(content.left + point.x * content.width, content.top + point.y * content.height, stroke.diameter * 0.5, 0, Math.PI * 2)
      context.fill()
      continue
    }
    context.beginPath()
    context.moveTo(content.left + points[0]!.x * content.width, content.top + points[0]!.y * content.height)
    for (let index = 1; index < points.length; index++)
      context.lineTo(content.left + points[index]!.x * content.width, content.top + points[index]!.y * content.height)
    context.stroke()
  }
  context.restore()

  // Удаляем всё, что полностью растворено. Активный штрих храним до pointerup.
  for (let index = strokes.length - 1; index >= 0; index--) {
    const stroke = strokes[index]!
    if (stroke !== activeStroke && now - stroke.startedAt >= FADE_DURATION_MS)
      strokes.splice(index, 1)
  }
}

function ensureAnimationLoop(): void {
  if (rafId !== null)
    return
  const tick = (now: number) => {
    rafId = null
    drawFrame(now)
    if (strokes.length > 0)
      rafId = requestAnimationFrame(tick)
  }
  rafId = requestAnimationFrame(tick)
}

function flushOutgoing(): void {
  if (outgoingTimer !== null) {
    clearTimeout(outgoingTimer)
    outgoingTimer = null
  }
  const stroke = outgoingStroke
  if (!stroke || !props.sharerId)
    return
  const points = stroke.points.slice(outgoingSentPoints)
  if (points.length === 0)
    return
  outgoingSentPoints = stroke.points.length
  const content = contentRect()
  const packet = {
    kind: 'screen-annotation' as const,
    sharerId: props.sharerId,
    strokeId: stroke.id,
    points: points.map(point => ({ x: point.x, y: point.y })),
    diameter: stroke.diameter,
    contentWidth: content.width,
    startedAt: stroke.startedAtEpoch,
  }
  sendScreenAnnotation(packet)
  broadcastLocalScreenAnnotation(packet)
}

function queueOutgoing(stroke: AnnotationStroke): void {
  if (!props.sharerId)
    return
  if (outgoingStroke !== stroke) {
    if (outgoingTimer !== null) {
      clearTimeout(outgoingTimer)
      outgoingTimer = null
    }
    outgoingStroke = stroke
    outgoingSentPoints = 0
  }
  if (outgoingTimer !== null)
    return
  outgoingTimer = window.setTimeout(flushOutgoing, 50)
}

function receiveScreenAnnotation(packet: ScreenAnnotationPacket): void {
  if (props.sharerId && packet.sharerId !== props.sharerId)
    return
  let stroke = strokes.find(item => item.id === packet.strokeId)
  if (!stroke) {
    const age = Math.max(0, Date.now() - packet.startedAt)
    const content = contentRect()
    const scale = content.width > 0 && packet.contentWidth > 0
      ? content.width / packet.contentWidth
      : 1
    stroke = {
      id: packet.strokeId,
      pointerId: null,
      points: [],
      startedAt: performance.now() - age,
      startedAtEpoch: packet.startedAt,
      diameter: Math.max(1, packet.diameter * scale),
    }
    strokes.push(stroke)
  }
  stroke.points.push(...packet.points)
  ensureAnimationLoop()
}

function resizeCanvas(): void {
  const canvas = canvasRef.value
  if (!canvas)
    return
  const rect = canvas.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0)
    return
  cssWidth = rect.width
  cssHeight = rect.height
  const dpr = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1))
  canvas.width = Math.max(1, Math.round(cssWidth * dpr))
  canvas.height = Math.max(1, Math.round(cssHeight * dpr))
  ctx = canvas.getContext('2d')
  if (ctx)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  drawFrame(performance.now())
}

function eventPoint(event: PointerEvent): StrokePoint | null {
  const canvas = canvasRef.value
  if (!canvas)
    return null
  const rect = canvas.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0)
    return null
  const content = contentRect()
  if (content.width <= 0 || content.height <= 0)
    return null
  const x = (event.clientX - rect.left - content.left) / content.width
  const y = (event.clientY - rect.top - content.top) / content.height
  if (x < 0 || x > 1 || y < 0 || y > 1)
    return null
  return { x, y }
}

function onPointerDown(event: PointerEvent): void {
  if (props.readonly)
    return
  if (event.pointerType === 'mouse' && event.button !== 0)
    return
  if (activePointerId !== null)
    return
  const point = eventPoint(event)
  if (!point)
    return
  event.preventDefault()
  const canvas = canvasRef.value
  try {
    canvas?.setPointerCapture(event.pointerId)
  }
  catch {
    // В некоторых браузерах захват недоступен для уже отпущенного указателя.
  }
  activePointerId = event.pointerId
  activeStroke = {
    id: crypto.randomUUID(),
    pointerId: event.pointerId,
    points: [point],
    startedAt: performance.now(),
    startedAtEpoch: Date.now(),
    diameter: diameter.value,
  }
  strokes.push(activeStroke)
  queueOutgoing(activeStroke)
  ensureAnimationLoop()
}

function onPointerMove(event: PointerEvent): void {
  if (props.readonly || event.pointerId !== activePointerId || !activeStroke)
    return
  const point = eventPoint(event)
  if (!point)
    return
  const last = activeStroke.points[activeStroke.points.length - 1]
  if (last && last.x === point.x && last.y === point.y)
    return
  activeStroke.points.push(point)
  queueOutgoing(activeStroke)
}

function finishStroke(event: PointerEvent): void {
  if (event.pointerId !== activePointerId)
    return
  const canvas = canvasRef.value
  try {
    if (canvas?.hasPointerCapture(event.pointerId))
      canvas.releasePointerCapture(event.pointerId)
  }
  catch {
    // Захват уже мог быть снят браузером.
  }
  activePointerId = null
  activeStroke = null
  flushOutgoing()
  ensureAnimationLoop()
}

function onWheel(event: WheelEvent): void {
  if (props.readonly || event.deltaY === 0)
    return
  event.preventDefault()
  const step = Math.max(1, Math.round(diameter.value * 0.18))
  diameter.value = Math.min(
    MAX_DIAMETER,
    Math.max(MIN_DIAMETER, diameter.value + (event.deltaY < 0
      ? step
      : -step)),
  )
  sizeBadgeVisible.value = true
  if (sizeBadgeTimer !== null)
    clearTimeout(sizeBadgeTimer)
  sizeBadgeTimer = window.setTimeout(() => {
    sizeBadgeVisible.value = false
    sizeBadgeTimer = null
  }, 1400)
}

onMounted(() => {
  unsubscribeScreenAnnotation = subscribeScreenAnnotation(receiveScreenAnnotation)
  const canvas = canvasRef.value
  if (!canvas)
    return
  resizeCanvas()
  observer = new ResizeObserver(resizeCanvas)
  observer.observe(canvas)
  if (!props.readonly) {
    sizeBadgeVisible.value = true
    sizeBadgeTimer = window.setTimeout(() => {
      sizeBadgeVisible.value = false
      sizeBadgeTimer = null
    }, 2500)
  }
})

onUnmounted(() => {
  unsubscribeScreenAnnotation?.()
  unsubscribeScreenAnnotation = null
  if (outgoingTimer !== null)
    clearTimeout(outgoingTimer)
  outgoingTimer = null
  observer?.disconnect()
  observer = null
  if (rafId !== null)
    cancelAnimationFrame(rafId)
  rafId = null
  if (sizeBadgeTimer !== null)
    clearTimeout(sizeBadgeTimer)
  sizeBadgeTimer = null
  strokes.length = 0
  activeStroke = null
  activePointerId = null
  ctx = null
})
</script>

<template>
  <div class="screen-annotation" :class="{ 'screen-annotation--readonly': readonly }" :title="t('call.drawing_on_the_screen_the_mouse_wheel_changes_the_diameter_of')">
    <canvas
      ref="canvasRef"
      class="screen-annotation__canvas"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="finishStroke"
      @pointercancel="finishStroke"
      @lostpointercapture="finishStroke"
      @wheel="onWheel"
    />
    <div v-if="sizeBadgeVisible" class="screen-annotation__badge">
      {{ t('call.pencil') }} {{ Math.round(diameter) }} px
    </div>
  </div>
</template>

<style scoped>
.screen-annotation {
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  pointer-events: none;
}

.screen-annotation__canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: crosshair;
  pointer-events: auto;
  touch-action: none;
}

.screen-annotation--readonly .screen-annotation__canvas {
  cursor: default;
  pointer-events: none;
}

.screen-annotation__badge {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 4px 8px;
  color: #fff;
  font-size: 11px;
  line-height: 1.2;
  background-color: rgba(0, 0, 0, 0.68);
  border-radius: 6px;
  pointer-events: none;
}
</style>
