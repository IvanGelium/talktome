import { describe, expect, it } from 'vitest'
import { Camera2D } from '@/features/tabletop/engine/camera2d'

describe('camera2D', () => {
  it('maps the center of the viewport to the camera position', () => {
    const camera = new Camera2D()
    camera.x = 10
    camera.y = 20
    camera.zoom = 4

    expect(camera.screenToWorld(50, 50, 100, 100)).toEqual({ x: 10, y: 20 })
  })

  it('projects larger world Y to the bottom of the screen', () => {
    const camera = new Camera2D()
    camera.x = 25
    camera.y = 15
    camera.zoom = 20
    expect(camera.worldToScreen(25, 15, 1000, 600)).toEqual({ x: 500, y: 300 })
    expect(camera.worldToScreen(25, 20, 1000, 600)).toEqual({ x: 500, y: 400 })
  })

  it('pans in world units using the current zoom', () => {
    const camera = new Camera2D()
    camera.zoom = 2

    camera.panByScreenDelta(10, -4)

    expect(camera.targetX).toBe(-5)
    expect(camera.targetY).toBe(2)
  })

  it('snaps to the target when smoothing is disabled', () => {
    const camera = new Camera2D()
    camera.smooth = false
    camera.targetX = 8
    camera.targetY = 6
    camera.targetZoom = 12

    camera.update(0.016)

    expect(camera.x).toBe(8)
    expect(camera.y).toBe(6)
    expect(camera.zoom).toBe(12)
  })
})
