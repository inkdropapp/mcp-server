import type { NoteAnchor } from '@inkdropapp/protocol-utils'
import type { Note } from 'inkdrop-model'

import {
  describeNoteLines,
  extractNoteLines,
  LINE_BREAK_PATTERN,
  type NoteLineRange
} from './note-anchor.js'
import {
  formatNoteOutline,
  listNoteSections,
  type NoteMdast,
  type NoteSection
} from './note-outline.js'

/** The response of `GET /note:<id>`. An app without support for `mdast` returns the bare note. */
export type NoteResponse = Note | { doc: Note; extra?: { mdast?: NoteMdast } }

export type NoteContentOptions = {
  /** The part of the note to read */
  anchor?: NoteAnchor
  /** Whether to return the whole body however long it is */
  full: boolean
}

export type NoteContent = {
  /** The note, with the part of its body that was asked for, or with none next to an outline */
  note: Omit<Note, 'body'> & { body?: string }
  /** What the agent must know about how `note` differs from the stored one */
  notices: Array<string>
}

/** The length in characters above which a note is returned as an outline. */
export const LONG_BODY_LENGTH = 20_000

const MIN_OUTLINE_SECTIONS = 2

function readLines(note: Note, lineRange: NoteLineRange): NoteContent {
  const noteLines = extractNoteLines(note.body, lineRange)
  return { note: { ...note, body: noteLines.text }, notices: [describeNoteLines(noteLines)] }
}

function describeOutline(
  body: string,
  bodyLines: ReadonlyArray<string>,
  sections: ReadonlyArray<NoteSection>
): string {
  return [
    `This note is long (${body.length} characters), so \`body\` is left out and this is its outline: the lines of each section, subsections included, and its heading.`,
    'Read the parts you need with a line anchor, such as `inkdrop://note/<id>#L5-L30`, or pass `full: true` to get the whole body.',
    '',
    formatNoteOutline(sections, bodyLines)
  ].join('\n')
}

function readWholeNote(
  note: Note,
  bodyLines: ReadonlyArray<string>,
  sections: ReadonlyArray<NoteSection>
): NoteContent {
  if (note.body.length <= LONG_BODY_LENGTH || sections.length < MIN_OUTLINE_SECTIONS) {
    return { note, notices: [] }
  }
  const { body, ...metadata } = note
  return { note: metadata, notices: [describeOutline(body, bodyLines, sections)] }
}

/**
 * Picks what to return of a note: the lines or the section its link points to, the outline of a
 * long note, or else the whole note.
 *
 * A long note is returned whole when it has no headings to outline, or when the app returned no
 * syntax tree to find them in.
 *
 * @param response - What the app returned for the note
 * @param options - What was asked for. `full` wins over an anchor
 */
export function selectNoteContent(
  response: NoteResponse,
  { anchor, full }: NoteContentOptions
): NoteContent {
  const note = 'doc' in response ? response.doc : response
  const mdast = 'doc' in response ? response.extra?.mdast : undefined
  if (full) {
    return { note, notices: [] }
  }
  if (anchor?.type === 'lines') {
    return readLines(note, anchor)
  }

  if (!mdast) {
    const notices =
      anchor?.type === 'heading'
        ? [
            `This version of Inkdrop does not report where headings are, so \`body\` holds the whole note and not only the section \`${anchor.slug}\`.`
          ]
        : []
    return { note, notices }
  }

  const bodyLines = note.body.split(LINE_BREAK_PATTERN)
  const sections = listNoteSections(mdast, bodyLines.length)
  if (anchor?.type !== 'heading') {
    return readWholeNote(note, bodyLines, sections)
  }
  const section = sections.find(({ slug }) => slug === anchor.slug)
  if (section) {
    return readLines(note, section)
  }
  const wholeNote = readWholeNote(note, bodyLines, sections)
  return {
    ...wholeNote,
    notices: [`This note has no heading whose slug is \`${anchor.slug}\`.`, ...wholeNote.notices]
  }
}
