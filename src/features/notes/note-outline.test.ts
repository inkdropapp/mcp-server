import { describe, expect, test } from 'bun:test'

import { formatNoteOutline, listNoteSections } from './note-outline.js'

const heading = (depth: number, line: number, id: string) => ({
  type: 'heading',
  depth,
  data: { id },
  position: { start: { line } }
})

describe('listNoteSections', () => {
  test('includes the subsections of a section, and runs the last one to the end', () => {
    const mdast = {
      children: [
        { type: 'paragraph', position: { start: { line: 1 } } },
        heading(1, 2, 'a'),
        heading(2, 4, 'b'),
        heading(3, 6, 'c'),
        heading(2, 8, 'd'),
        heading(1, 10, 'e')
      ]
    }

    expect(listNoteSections(mdast, 12)).toEqual([
      { slug: 'a', level: 1, startLine: 2, endLine: 9 },
      { slug: 'b', level: 2, startLine: 4, endLine: 7 },
      { slug: 'c', level: 3, startLine: 6, endLine: 7 },
      { slug: 'd', level: 2, startLine: 8, endLine: 9 },
      { slug: 'e', level: 1, startLine: 10, endLine: 12 }
    ])
  })

  test('lists nothing for a note without headings', () => {
    expect(listNoteSections({ children: [{ type: 'paragraph' }] }, 1)).toEqual([])
  })
})

describe('formatNoteOutline', () => {
  test('gives the lines and the heading of each section', () => {
    const sections = [
      { level: 1, startLine: 1, endLine: 4 },
      { level: 2, startLine: 3, endLine: 4 }
    ]

    expect(formatNoteOutline(sections, ['# A', '', '## `B`', 'text'])).toBe(
      'L1-L4 # A\nL3-L4 ## `B`'
    )
  })

  test('marks the level of a heading that is underlined', () => {
    const sections = [{ level: 2, startLine: 1, endLine: 2 }]

    expect(formatNoteOutline(sections, ['Title', '---'])).toBe('L1-L2 ## Title')
  })
})
