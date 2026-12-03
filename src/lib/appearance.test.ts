import { describe, expect, it } from 'vitest'
import { parseAppearance } from './appearance'

describe('where the tint shows (colorOn)', () => {
  it('is on both by default', () => {
    expect(parseAppearance({ style: 'friendly' }).colorOn).toBe('both')
  })

  it('turns the old tinted text into the accent', () => {
    expect(parseAppearance({ style: 'quiet', tintOn: 'text' }).colorOn).toBe('accent')
    expect(parseAppearance({ style: 'friendly', tintOn: 'both' }).colorOn).toBe('both')
  })

  it("keeps Friendly's and Tactile's buttons in the tint (they always took it), and Quiet's grey", () => {
    expect(parseAppearance({ style: 'friendly', tintOn: 'background' }).colorOn).toBe('both')
    expect(parseAppearance({ style: 'tactile', tintOn: 'background' }).colorOn).toBe('both')
    expect(parseAppearance({ style: 'quiet', tintOn: 'background' }).colorOn).toBe('background')
  })

  it('leaves a new choice alone, and drops the old key', () => {
    const a = parseAppearance({ style: 'friendly', colorOn: 'background', tintOn: 'both' })
    expect(a.colorOn).toBe('background')
    expect('tintOn' in a).toBe(false)
  })
})
