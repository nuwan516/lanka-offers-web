import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { resolveImageUrl } from '../../src/lib/image-url.ts'

describe('resolveImageUrl', () => {
  it('resolves relative and absolute HTTPS URLs without throwing', () => {
    assert.equal(resolveImageUrl('/api/images/a.png'), '/api/images/a.png')
    assert.equal(resolveImageUrl('images/a.png', '/assets'), '/assets/images/a.png')
    assert.equal(
      resolveImageUrl('/api/images/a.png', 'https://api.example.com'),
      'https://api.example.com/api/images/a.png',
    )
    assert.equal(resolveImageUrl('https://cdn.example.com/a.png'), 'https://cdn.example.com/a.png')
  })

  it('rejects unsafe URLs and handles absent or malformed input', () => {
    for (const value of [
      null,
      '',
      'javascript:alert(1)',
      'data:image/png,x',
      '//evil.example/a',
      '\\evil.example/a',
      'https://[invalid',
    ]) {
      assert.equal(resolveImageUrl(value), null)
    }
  })
})
