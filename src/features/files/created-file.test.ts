import { describe, expect, test } from 'bun:test'

import { buildFileEmbedMarkdown, defaultImageFileName } from './created-file.js'

describe('defaultImageFileName', () => {
  test('takes the extension from the content type', () => {
    expect(defaultImageFileName('image/png')).toBe('image.png')
  })
})

describe('buildFileEmbedMarkdown', () => {
  test('links the attachment with its file name as the alt text', () => {
    expect(buildFileEmbedMarkdown('file:abc123', 'image.png')).toBe(
      '![image.png](inkdrop://file:abc123)'
    )
  })
})
