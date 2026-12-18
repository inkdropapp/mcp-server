import { describe, expect, test } from 'bun:test'

import {
  buildIntroductionGuide,
  ONBOARDING_QUESTIONS
} from '../../../src/features/introduction/guide.js'

describe('buildIntroductionGuide', () => {
  const guide = buildIntroductionGuide()

  test('points the agent at the index of the docs', () => {
    expect(guide).toContain('https://docs.inkdrop.app/llms.txt')
  })

  test('asks three questions, each with four options to pick from', () => {
    expect(ONBOARDING_QUESTIONS).toHaveLength(3)
    for (const [index, { question, options }] of ONBOARDING_QUESTIONS.entries()) {
      expect(options).toHaveLength(4)
      expect(guide).toContain(`${index + 1}. **${question}**`)
      for (const option of options) {
        expect(guide).toContain(`   - ${option}`)
      }
    }
  })

  test('lets the user pick several options, answer freely, or skip the questions', () => {
    expect(guide).toContain('Let the user pick several options and write their own answer')
    expect(guide).toContain('they can skip them')
    expect(guide).toContain('If the user skips the questions, go to step 4.')
  })

  test('saves the answers to the Learn notebook, then Inbox, found by ID', () => {
    expect(guide).toContain('Title the note "How my agent works with my notes"')
    expect(guide.indexOf('Call `create-note`')).toBeGreaterThan(
      guide.indexOf('Call `list-templates`')
    )
    expect(guide.indexOf('`book:learn`')).toBeGreaterThan(-1)
    expect(guide.indexOf('`book:inbox`')).toBeGreaterThan(guide.indexOf('`book:learn`'))
    expect(guide).toContain('use the first notebook of the list')
  })

  test('gives the note one section per question', () => {
    for (const { noteHeading } of ONBOARDING_QUESTIONS) {
      expect(guide).toContain(`\`## ${noteHeading}\``)
    }
  })

  test('recommends templates under the answers as note links, from the list of templates', () => {
    expect(guide).toContain('Call `list-templates`')
    expect(guide).toContain('`note:template:bug-fix` becomes `inkdrop://note/template:bug-fix`')
    expect(guide).toContain('only ones the tool returned')
  })

  test('gives each recommended template an example prompt to copy', () => {
    expect(guide).toContain('Under each template, add one example prompt')
    expect(guide).toContain('in a code block so they can copy it')
    expect(guide).toContain('Point the user at the example prompts in the note')
  })

  test('ends by sending the user back to the setup wizard and the note', () => {
    expect(guide).toContain('finish the setup wizard in the app')
  })
})
