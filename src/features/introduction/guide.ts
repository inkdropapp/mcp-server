import { docUrl } from 'inkdrop-consts'

export type OnboardingQuestion = {
  question: string
  /** The answers to offer. The user may pick several, or write their own. */
  options: ReadonlyArray<string>
  /** The heading the answers go under in the onboarding note */
  noteHeading: string
}

export const ONBOARDING_NOTE_TITLE = 'How my agent works with my notes'

/** The notebooks the onboarding note goes to, the first that exists. Every new account starts with both. */
export const ONBOARDING_NOTEBOOK_IDS = ['book:learn', 'book:inbox'] as const

export const DOCS_INDEX_URL = `${docUrl}llms.txt`

export const ONBOARDING_QUESTIONS: ReadonlyArray<OnboardingQuestion> = [
  {
    question: 'What are you working on?',
    options: [
      'A product or app of my own',
      'Projects for a company or clients',
      'Open source',
      'Learning and side projects'
    ],
    noteHeading: 'What I am working on'
  },
  {
    question: 'What do you want to keep as notes?',
    options: [
      'Plans and decisions for a task',
      'Bug investigations and fixes',
      'Things I learn, such as snippets and how-tos',
      'Summaries of work sessions'
    ],
    noteHeading: 'What to keep as notes'
  },
  {
    question: 'How should your agent use your notes?',
    options: [
      'Read related notes before starting a task',
      'Write a plan note before coding',
      'Save a summary when a task is done',
      'Only when I ask'
    ],
    noteHeading: 'How my agent uses my notes'
  }
]

function formatQuestion({ question, options }: OnboardingQuestion, index: number): string {
  return [`${index + 1}. **${question}**`, ...options.map(option => `   - ${option}`)].join('\n')
}

/**
 * Builds the steps an agent follows to introduce Inkdrop to a new user: what to tell them, the
 * onboarding questions to ask, the note to save from the answers, and how to wrap up.
 *
 * @returns The guide as Markdown, addressed to the agent
 */
export function buildIntroductionGuide(): string {
  const [preferredNotebookId, fallbackNotebookId] = ONBOARDING_NOTEBOOK_IDS
  return `# Introducing Inkdrop

Follow these steps in order. Talk to the user in the language they use.

## 1. Introduce Inkdrop

Tell the user, in a few short sentences:

- Inkdrop is a Markdown note-taking app for developers. Notes live in notebooks, carry tags and a status (active, on hold, completed or dropped), and sync between devices with end-to-end encryption.
- Through this MCP server you can search, read, create and edit their notes, notebooks and tags.
- A note you create or change gets an unread mark in the app, so the user sees what you wrote.
- Common ways to work together: plan a task in a note before coding, keep bug investigations, save a summary of a session, and read related notes before starting a task.

For anything else about Inkdrop, read the index of the docs at ${DOCS_INDEX_URL} and follow its links.

## 2. Ask the onboarding questions

Tell the user that three short questions follow, and that they can skip them.

- If you have a tool for asking the user questions (such as AskUserQuestion), use it. Let the user pick several options and write their own answer.
- Otherwise, show each question with its options as a list, and ask the user to name any number of them or answer in their own words.
- Translate the questions and options into the user's language.

${ONBOARDING_QUESTIONS.map(formatQuestion).join('\n\n')}

If the user skips the questions, go to step 4.

## 3. Save the answers as a note

1. Call \`list-notebooks\`. Use the notebook with the ID \`${preferredNotebookId}\`. If it is gone, use \`${fallbackNotebookId}\`. If that is gone too, use the first notebook of the list. Find them by ID: their names are translated.
2. Title the note "${ONBOARDING_NOTE_TITLE}", translated into the user's language.
3. Write the body in the user's language, with one section per question:
${ONBOARDING_QUESTIONS.map(({ noteHeading }) => `   - \`## ${noteHeading}\``).join('\n')}
4. Under each heading, list what the user answered. Add nothing they did not say.
5. Call \`list-templates\`. Under each answer that a template fits, add the template as a sub-item: a note link to it and a few words on when to use it.
   - A note link is \`[Template title](inkdrop://note/<id>)\`, where \`<id>\` is the template's \`_id\` without its \`note:\` prefix. For example, \`note:template:bug-fix\` becomes \`inkdrop://note/template:bug-fix\`.
   - Recommend at most three templates per answer, and only ones the tool returned. Leave an answer without templates when none fits.
6. Under each template, add one example prompt that the user can give you to use it, in a code block so they can copy it.
   - Write the prompt in the user's language and name the template by its title, such as "Plan the next feature of my app in an Inkdrop note from the Feature plan template".
   - Fit it to what the user said they are working on. Make each prompt different.
7. Call \`create-note\` with that notebook, the title and the body.

## 4. Wrap up

- If you saved the note, tell the user it is waiting in Inkdrop with an unread mark: finish the setup wizard in the app if it is still open, then open the note. They can edit it whenever they want you to work differently.
- Point the user at the example prompts in the note as the next thing to try. If you saved no note, suggest two or three prompts here instead, such as "Write a plan for this task as a note in Inkdrop".
`
}
