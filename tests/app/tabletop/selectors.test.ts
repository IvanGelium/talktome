import { describe, expect, it } from 'vitest'
import {
  canGroupSelectedIntoStack,
  canMergeSelectedIntoStack,
  canMergeSelectedWithChip,
  canTakeAnySelectedToHand,
} from '@/features/tabletop/model/selectors'
import { makeChip, makeSession, makeStack } from './fixtures'

describe('tabletop selection selectors', () => {
  it('allows taking only chips that have the take-to-hand flag', () => {
    const session = makeSession()
    session.chips.push(
      makeChip('fixed', { canTakeToHand: false }),
      makeChip('movable', { canTakeToHand: true }),
    )

    expect(canTakeAnySelectedToHand(session, ['fixed'])).toBe(false)
    expect(canTakeAnySelectedToHand(session, ['fixed', 'movable'])).toBe(true)
    expect(canTakeAnySelectedToHand(session, [])).toBe(false)
    expect(canTakeAnySelectedToHand(null, ['movable'])).toBe(false)
  })

  it('groups a selection when every known entity has the same kind', () => {
    const session = makeSession()
    session.chips.push(
      makeChip('a', { kind: 'coin' }),
      makeChip('b', { kind: 'coin' }),
      makeChip('other', { kind: 'token' }),
    )
    session.stacks.push(makeStack('stack', { kind: 'coin' }))

    expect(canGroupSelectedIntoStack(session, ['a', 'b'])).toBe(true)
    expect(canGroupSelectedIntoStack(session, ['a', 'stack'])).toBe(true)
    expect(canGroupSelectedIntoStack(session, ['a', 'other'])).toBe(false)
    expect(canGroupSelectedIntoStack(session, ['a', 'b', 'other'])).toBe(true)
    expect(canGroupSelectedIntoStack(session, ['a', 'missing'])).toBe(false)
    expect(canGroupSelectedIntoStack(session, ['a'])).toBe(false)
  })

  it('merges a chip only with a different selected entity of the same kind', () => {
    const session = makeSession()
    const target = makeChip('target', { kind: 'coin' })
    session.chips.push(
      target,
      makeChip('same-kind', { kind: 'coin' }),
      makeChip('other-kind', { kind: 'token' }),
    )

    expect(canMergeSelectedWithChip(session, ['same-kind'], target)).toBe(true)
    expect(canMergeSelectedWithChip(session, ['target'], target)).toBe(false)
    expect(canMergeSelectedWithChip(session, ['other-kind'], target)).toBe(false)
  })

  it('merges into a stack only with a different selected entity of the same kind', () => {
    const session = makeSession()
    const target = makeStack('target-stack', { kind: 'coin' })
    session.chips.push(
      makeChip('same-kind', { kind: 'coin' }),
      makeChip('other-kind', { kind: 'token' }),
    )
    session.stacks.push(
      target,
      makeStack('same-kind-stack', { kind: 'coin' }),
    )

    expect(canMergeSelectedIntoStack(session, ['same-kind'], target)).toBe(true)
    expect(canMergeSelectedIntoStack(session, ['same-kind-stack'], target)).toBe(true)
    expect(canMergeSelectedIntoStack(session, ['target-stack'], target)).toBe(false)
    expect(canMergeSelectedIntoStack(session, ['other-kind'], target)).toBe(false)
  })
})
