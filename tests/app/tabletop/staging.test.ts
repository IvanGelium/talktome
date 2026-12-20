import { describe, expect, it } from 'vitest'
import { getStagingRect, isPointInStaging, isStagingBoxDecorVisible, normalizeStagingConfig } from '@/features/tabletop/model/staging'
import { makeSession } from './fixtures'

describe('staging zone', () => {
  it('is enabled by default with ten cells on the right edge', () => {
    expect(getStagingRect(makeSession())).toEqual({ x: 40, y: 0, width: 10, height: 30 })
  })

  it('cuts x from the right and y from the bottom by grid cells', () => {
    const session = makeSession()
    session.staging = {
      enabled: true,
      axis: 'x',
      cells: 4,
      borderWidth: 2,
      borderOpacity: 20,
      borderColor: '#d7a84a',
      boxColor: '#3b4652',
      label: 'Зона мастера',
    }
    expect(getStagingRect(session)).toEqual({ x: 46, y: 0, width: 4, height: 30 })

    session.staging = {
      enabled: true,
      axis: 'y',
      cells: 3,
      borderWidth: 2,
      borderOpacity: 20,
      borderColor: '#d7a84a',
      boxColor: '#3b4652',
      label: 'Зона мастера',
    }
    session.grid.cellUnits = 2
    expect(getStagingRect(session)).toEqual({ x: 0, y: 24, width: 50, height: 6 })
    expect(isPointInStaging(session, { x: 20, y: 24 })).toBe(true)
    expect(isPointInStaging(session, { x: 20, y: 23.9 })).toBe(false)
  })

  it('clamps the strip to the table size', () => {
    const session = makeSession()
    session.staging = {
      enabled: true,
      axis: 'x',
      cells: 1000,
      borderWidth: 2,
      borderOpacity: 20,
      borderColor: '#d7a84a',
      boxColor: '#3b4652',
      label: 'Зона мастера',
    }
    expect(getStagingRect(session)).toEqual({ x: 0, y: 0, width: 50, height: 30 })
  })

  it('normalizes the border opacity and defaults legacy configs to 20%', () => {
    const session = makeSession()
    expect(session.staging.borderOpacity).toBe(20)
    expect(normalizeStagingConfig({ enabled: true }).borderOpacity).toBe(20)
    expect(normalizeStagingConfig({ enabled: true, borderOpacity: 150 }).borderOpacity).toBe(100)
  })

  it('defaults the box color and label, and hides decor in narrow zones', () => {
    const config = normalizeStagingConfig({ enabled: true })
    expect(config.boxColor).toBe('#3b4652')
    expect(config.label).toBe('Зона мастера')
    expect(normalizeStagingConfig({ enabled: true, label: '  Имя\nширмы  ' }).label).toBe('Имя ширмы')
    expect(isStagingBoxDecorVisible({ x: 0, y: 0, width: 1.99, height: 20 })).toBe(false)
    expect(isStagingBoxDecorVisible({ x: 0, y: 0, width: 20, height: 1.99 })).toBe(false)
    expect(isStagingBoxDecorVisible({ x: 0, y: 0, width: 2, height: 2 })).toBe(true)
  })
})
