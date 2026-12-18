// @vitest-environment happy-dom

import { describe, expect, it } from 'vitest'
import { sanitizeAndLinkify } from '@/features/chat/messageHtml'

describe('sanitizeAndLinkify', () => {
  it('keeps the supported formatting tags', () => {
    const html = '<strong>bold</strong> <b>also bold</b> <em>em</em> <i>italic</i> <code>code</code>'

    expect(sanitizeAndLinkify(html)).toBe(
      '<strong>bold</strong> <strong>also bold</strong> <em>em</em> <em>italic</em> <code>code</code>',
    )
  })

  it('drops unsupported elements but keeps their escaped text', () => {
    expect(sanitizeAndLinkify('<img src=x onerror="alert(1)"><span>safe &amp; sound</span>'))
      .toBe('safe &amp; sound')
    expect(sanitizeAndLinkify('<script>alert(1)</script>')).toBe('alert(1)')
  })

  it('turns line breaks and paragraphs into leading br separators', () => {
    expect(sanitizeAndLinkify('<p>one</p><div>two</div><br>three')).toBe('one<br>two<br>three')
    expect(sanitizeAndLinkify('<br><div></div><br>text')).toBe('text')
  })

  it('linkifies plain-text URLs inside text nodes', () => {
    expect(sanitizeAndLinkify('Go to https://example.com/path')).toBe(
      'Go to <a href="https://example.com/path" target="_blank" rel="noopener noreferrer">https://example.com/path</a>',
    )
  })
})
