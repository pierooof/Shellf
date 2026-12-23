import { expect, test } from 'vitest'
import { normalizeUrl } from '../../server/lib/normalizeUrl.ts'

test.each([
  ['https://Example.com/docs/', 'http://example.com/docs'],
  ['https://example.com:443/', 'https://example.com'],
  ['https://example.com/a?b=2&a=1', 'https://example.com/a?a=1&b=2'],
  ['https://example.com/a?utm_source=x&utm_medium=y', 'https://example.com/a'],
  ['https://example.com/a#seccion', 'https://example.com/a'],
])('%s equivale a %s', (a, b) => {
  expect(normalizeUrl(a)).toBe(normalizeUrl(b))
})

test.each([
  ['https://example.com/a', 'https://example.com/b'],
  ['https://example.com/A', 'https://example.com/a'],
  ['https://example.com/?id=1', 'https://example.com/?id=2'],
  ['https://example.com/#/uno', 'https://example.com/#/dos'],
  ['https://example.com:8080/', 'https://example.com/'],
])('%s no equivale a %s', (a, b) => {
  expect(normalizeUrl(a)).not.toBe(normalizeUrl(b))
})
