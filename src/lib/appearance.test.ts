import { describe, expect, it } from 'vitest'
import { DEFAULT_APPEARANCE, parseAppearance, withStyle } from './appearance'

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

  it('turns Sand into Orange, and an older Tactile look without a tint into Orange (its signal was orange)', () => {
    expect(parseAppearance({ style: 'quiet', tint: 'sand', colorOn: 'both' }).tint).toBe('orange')
    expect(parseAppearance({ style: 'tactile', tint: 'neutral', tintOn: 'background' }).tint).toBe('orange')
    expect(parseAppearance({ style: 'tactile', tint: 'neutral', colorOn: 'both' }).tint).toBe('neutral')
  })

  it('leaves a new choice alone, and drops the old key', () => {
    const a = parseAppearance({ style: 'friendly', colorOn: 'background', tintOn: 'both' })
    expect(a.colorOn).toBe('background')
    expect('tintOn' in a).toBe(false)
  })
})

describe('switching styles', () => {
  it("brings the new style's own theme, whatever was changed before", () => {
    const custom = { ...DEFAULT_APPEARANCE, style: 'friendly' as const, tint: 'sage' as const, corners: 'sharp' as const, colorOn: 'background' as const, texture: 'dots' as const, textSize: 'l' as const }
    const tactile = withStyle(custom, 'tactile')
    expect([tactile.tint, tactile.corners, tactile.colorOn, tactile.texture]).toEqual(['orange', 'rounded', 'accent', 'none'])
    // Reading comfort stays
    expect(tactile.textSize).toBe('l')
    expect([withStyle(tactile, 'quiet').tint, withStyle(tactile, 'quiet').colorOn]).toEqual(['neutral', 'both'])
  })
})
