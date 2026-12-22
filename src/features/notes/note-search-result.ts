import type {
  HighlightMarkPosition,
  NoteQueryResultExtraInfo,
  NoteQueryResultIncludingDocs
} from '@inkdropapp/types'
import type { Note } from 'inkdrop-model'

import { LINE_BREAK_PATTERN } from './note-anchor.js'

/** A row of `GET /notes` when it is asked for highlights. */
export type HighlightedNoteRow = NoteQueryResultIncludingDocs<
  Note,
  NoteQueryResultExtraInfo
>['rows'][number]

/** A row of `GET /notes`. An app without support for highlights returns the bare note. */
export type NoteSearchRow = Note | HighlightedNoteRow

export type MatchingLine = {
  /** The 1-based line number, as in a note link's `#L5` anchor. */
  line: number
  /** The line, cut around its first match when it is long. */
  text: string
}

export type NoteSearchSummary = Omit<Note, 'body'> & {
  /** The start of the body, when no line of it is known to match. */
  body?: string
  matches?: Array<MatchingLine>
  hasMoreMatches?: true
}

export const BODY_PREVIEW_LENGTH = 200
export const MAX_MATCHING_LINES = 5

const MAX_LINE_TEXT_LENGTH = 200
const CONTEXT_LENGTH_BEFORE_MATCH = 80
/** The app reports no more positions than this for one note body. */
const MAX_REPORTED_HIGHLIGHTS = 30
const ELLIPSIS = '…'

function cutAroundColumn(lineText: string, column: number): string {
  if (lineText.length <= MAX_LINE_TEXT_LENGTH) {
    return lineText
  }
  const start = Math.max(
    0,
    Math.min(column - CONTEXT_LENGTH_BEFORE_MATCH, lineText.length - MAX_LINE_TEXT_LENGTH)
  )
  const end = start + MAX_LINE_TEXT_LENGTH
  const excerpt = lineText.slice(start, end).toWellFormed()
  return `${start > 0 ? ELLIPSIS : ''}${excerpt}${end < lineText.length ? ELLIPSIS : ''}`
}

/**
 * Finds the lines that hold the highlighted matches, each line once.
 *
 * @param body - The note body
 * @param highlights - The match positions in the body, in ascending order
 */
export function findMatchingLines(
  body: string,
  highlights: ReadonlyArray<HighlightMarkPosition>
): Array<MatchingLine> {
  const lines = body.split(LINE_BREAK_PATTERN)
  const columnsByLine = new Map<number, number>()
  for (const { offStart } of highlights) {
    const linesUpToMatch = body.slice(0, offStart).split(LINE_BREAK_PATTERN)
    const line = linesUpToMatch.length
    if (!columnsByLine.has(line)) {
      columnsByLine.set(line, linesUpToMatch.at(-1)?.length ?? 0)
    }
  }
  return [...columnsByLine].map(([line, column]) => ({
    line,
    text: cutAroundColumn(lines[line - 1] ?? '', column)
  }))
}

/**
 * Shortens a found note to what tells an agent whether and where to read it: the lines that match,
 * or the start of the body when no line matches or the app reports no positions.
 *
 * @param row - A row of the `GET /notes` response
 */
export function summarizeSearchRow(row: NoteSearchRow): NoteSearchSummary {
  const { doc, extra }: HighlightedNoteRow = 'doc' in row ? row : { doc: row }
  const { body, ...metadata } = doc
  const highlights = extra?.fts?.bodyHighlights ?? []
  if (highlights.length === 0) {
    return { ...metadata, body: body.slice(0, BODY_PREVIEW_LENGTH) }
  }

  const matchingLines = findMatchingLines(body, highlights)
  const hasMoreMatches =
    matchingLines.length > MAX_MATCHING_LINES || highlights.length >= MAX_REPORTED_HIGHLIGHTS
  return {
    ...metadata,
    matches: matchingLines.slice(0, MAX_MATCHING_LINES),
    ...(hasMoreMatches ? { hasMoreMatches } : null)
  }
}
