import { describe, expect, test } from 'bun:test'

import type { HighlightMarkPosition } from '@inkdropapp/types'
import type { Note } from 'inkdrop-model'

import { findMatchingLines, MAX_MATCHING_LINES, summarizeSearchRow } from './note-search-result.js'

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

function highlightsOf(body: string, keyword: string): Array<HighlightMarkPosition> {
  return [...body.matchAll(new RegExp(keyword, 'g'))].map(({ index }) => {
    const linesUpToMatch = body.slice(0, index).split('\n')
    const chStart = linesUpToMatch.at(-1)?.length ?? 0
    return {
      offStart: index,
      offEnd: index + keyword.length,
      line: linesUpToMatch.length - 1,
      chStart,
      chEnd: chStart + keyword.length
    }
  })
}

function summarize(body: string, keyword: string) {
  const bodyHighlights = highlightsOf(body, keyword)
  return summarizeSearchRow({
    doc: noteWithBody(body),
    extra: { fts: { titleHighlights: [], bodyHighlights } }
  })
}

describe('findMatchingLines', () => {
  test('numbers lines from 1', () => {
    const body = 'region one\ntwo\nregion three'

    expect(findMatchingLines(body, highlightsOf(body, 'region'))).toEqual([
      { line: 1, text: 'region one' },
      { line: 3, text: 'region three' }
    ])
  })

  test('returns a line with several matches once', () => {
    const body = 'one\nregion to region'

    expect(findMatchingLines(body, highlightsOf(body, 'region'))).toEqual([
      { line: 2, text: 'region to region' }
    ])
  })

  test('counts CRLF and CR line breaks as `read-note` does', () => {
    const body = 'one\r\ntwo\rregion'

    expect(findMatchingLines(body, highlightsOf(body, 'region'))).toEqual([
      { line: 3, text: 'region' }
    ])
  })

  test('cuts a long line around its match', () => {
    const body = `${'a'.repeat(500)}region${'b'.repeat(500)}`

    const [match] = findMatchingLines(body, highlightsOf(body, 'region'))

    expect(match?.text).toBe(`…${'a'.repeat(80)}region${'b'.repeat(114)}…`)
  })

  test('keeps the end of a long line when the match is there', () => {
    const body = `${'a'.repeat(500)}region`

    const [match] = findMatchingLines(body, highlightsOf(body, 'region'))

    expect(match?.text).toBe(`…${'a'.repeat(194)}region`)
  })
})

describe('summarizeSearchRow', () => {
  test('returns the matching lines in place of the body', () => {
    const summary = summarize('one\nregion', 'region')

    expect(summary).toMatchObject({ _id: 'note:abc123', matches: [{ line: 2, text: 'region' }] })
    expect(summary).not.toHaveProperty('body')
    expect(summary).not.toHaveProperty('hasMoreMatches')
  })

  test('limits the matching lines and says that there are more', () => {
    const summary = summarize('region\n'.repeat(MAX_MATCHING_LINES + 1), 'region')

    expect(summary.matches).toHaveLength(MAX_MATCHING_LINES)
    expect(summary.hasMoreMatches).toBe(true)
  })

  test('says that there may be more when the app reports as many positions as it can', () => {
    expect(summarize('region '.repeat(30), 'region').hasMoreMatches).toBe(true)
  })

  test('returns the start of the body when only the title matches', () => {
    const summary = summarize('a'.repeat(300), 'region')

    expect(summary.body).toBe('a'.repeat(200))
    expect(summary).not.toHaveProperty('matches')
  })

  test('returns the start of the body for the bare note of an older app', () => {
    const summary = summarizeSearchRow(noteWithBody('a'.repeat(300)))

    expect(summary).toMatchObject({ _id: 'note:abc123', body: 'a'.repeat(200) })
    expect(summary).not.toHaveProperty('matches')
  })
})
