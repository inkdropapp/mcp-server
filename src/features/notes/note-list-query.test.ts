import { describe, expect, test } from 'bun:test'

import { buildNoteListQuery, type NoteListOptions } from './note-list-query.js'

const LIST_OPTIONS: NoteListOptions = { tagIds: [], sort: 'title', descending: true, limit: 100 }

describe('buildNoteListQuery', () => {
  test('asks for descending order', () => {
    expect(buildNoteListQuery(LIST_OPTIONS).descending).toBe(true)
  })

  test('leaves `descending` out for ascending order', () => {
    const query = buildNoteListQuery({ ...LIST_OPTIONS, descending: false })

    expect(query.descending).toBeUndefined()
  })

  test('merges the notebook and tag filters into the keyword', () => {
    const query = buildNoteListQuery({
      ...LIST_OPTIONS,
      bookId: 'book:work',
      tagIds: ['tag:a', 'tag:b'],
      keyword: 'release'
    })

    expect(query.keyword).toBe('book:work tag:a tag:b release')
  })
})
