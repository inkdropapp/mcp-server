import { describe, expect, test } from 'bun:test'

import type { Note } from 'inkdrop-model'

import { LONG_BODY_LENGTH, selectNoteContent } from './note-content.js'

function noteWithBody(body: string): Note {
  return {
    _id: 'note:abc123',
    _rev: '1-a',
    doctype: 'markdown',
    title: 'Runbook',
    body,
    bookId: 'book:work',
    tags: [],
    status: 'none',
    share: 'private',
    numOfTasks: 0,
    numOfCheckedTasks: 0,
    createdAt: 1,
    updatedAt: 1,
    timestamp: 1
  }
}

const heading = (depth: number, line: number, id: string) => ({
  type: 'heading',
  depth,
  data: { id },
  position: { start: { line } }
})

const SHORT_NOTE = noteWithBody('# Setup\none\n## Details\ntwo\n# Usage\nthree')
const LONG_NOTE = noteWithBody(`# Setup\n${'a'.repeat(LONG_BODY_LENGTH)}\n# Usage\nthree`)
const SHORT_RESPONSE = {
  doc: SHORT_NOTE,
  extra: {
    mdast: { children: [heading(1, 1, 'setup'), heading(2, 3, 'details'), heading(1, 5, 'usage')] }
  }
}
const LONG_RESPONSE = {
  doc: LONG_NOTE,
  extra: { mdast: { children: [heading(1, 1, 'setup'), heading(1, 3, 'usage')] } }
}

describe('selectNoteContent', () => {
  test('returns a short note as it is', () => {
    expect(selectNoteContent(SHORT_RESPONSE, { full: false })).toEqual({
      note: SHORT_NOTE,
      notices: []
    })
  })

  test('returns the outline of a long note in place of its body', () => {
    const { note, notices } = selectNoteContent(LONG_RESPONSE, { full: false })

    expect(note).toMatchObject({ _id: 'note:abc123', _rev: '1-a' })
    expect(note).not.toHaveProperty('body')
    expect(notices).toHaveLength(1)
    expect(notices[0]).toContain('`full: true`')
    expect(notices[0]).toEndWith('\nL1-L2 # Setup\nL3-L4 # Usage')
  })

  test('returns the whole body of a long note when asked to', () => {
    expect(selectNoteContent(LONG_RESPONSE, { full: true })).toEqual({
      note: LONG_NOTE,
      notices: []
    })
  })

  test('returns a long note whole when it has no headings to outline', () => {
    const note = noteWithBody('a'.repeat(LONG_BODY_LENGTH + 1))

    expect(
      selectNoteContent({ doc: note, extra: { mdast: { children: [] } } }, { full: false })
    ).toEqual({ note, notices: [] })
  })

  test('returns the lines of a line anchor', () => {
    const anchor = { type: 'lines', startLine: 3, endLine: 4 } as const
    const { note, notices } = selectNoteContent(LONG_RESPONSE, { anchor, full: false })

    expect(note.body).toBe('# Usage\nthree')
    expect(notices[0]).toStartWith('`body` holds only lines 3-4')
  })

  test('returns the section of a heading anchor with its subsections', () => {
    const anchor = { type: 'heading', slug: 'setup' } as const
    const { note, notices } = selectNoteContent(SHORT_RESPONSE, { anchor, full: false })

    expect(note.body).toBe('# Setup\none\n## Details\ntwo')
    expect(notices[0]).toStartWith('`body` holds only lines 1-4')
  })

  test('says so when no heading has the slug, and returns what a plain read does', () => {
    const anchor = { type: 'heading', slug: 'missing' } as const

    expect(selectNoteContent(SHORT_RESPONSE, { anchor, full: false })).toEqual({
      note: SHORT_NOTE,
      notices: ['This note has no heading whose slug is `missing`.']
    })
    expect(selectNoteContent(LONG_RESPONSE, { anchor, full: false }).notices).toHaveLength(2)
  })

  test('returns the whole note of an app that reports no headings', () => {
    const anchor = { type: 'heading', slug: 'usage' } as const

    expect(selectNoteContent(LONG_NOTE, { full: false })).toEqual({ note: LONG_NOTE, notices: [] })
    const { note, notices } = selectNoteContent(LONG_NOTE, { anchor, full: false })
    expect(note).toEqual(LONG_NOTE)
    expect(notices[0]).toStartWith('This version of Inkdrop does not report where headings are')
  })
})
