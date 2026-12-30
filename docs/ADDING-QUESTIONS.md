# Adding a question

You only need to edit files in the `questions` folder. The app finds new questions and topics by itself.

1. Open `questions/contract.json`. For a new module, create a new file ending in `.json`, containing `[` and `]`.
2. Go to the end of the file. Add a comma after the last `}`, before the final `]`. Skip the comma if the file has no questions yet.
3. Copy everything from `docs/question-template.json` and paste it before the final `]`.
4. Fill in every blank. Give it an `id` nobody else has used, such as `contract-021`.
5. Save the file, then run `npm.cmd run validate`. It lists anything that needs fixing.

## Good to know

- **Topics:** spell the topic exactly like the existing ones, or the app will treat it as a new topic.
- **Paragraphs:** to start a new paragraph in a scenario, type `\n\n`.
- **Quote marks:** to use `"` inside your text, type `\"`.
- **Options:** don't mention option letters in the explanations.
- **Sources:** if you aren't sure of a source, write `SOURCE NEEDED`. Never guess.
- **Own words:** don't copy questions from a university, exam or provider.
- **Ids:** don't change an id once the app is in use, because saved progress will depend on it.

## Marking a question as checked

Only do this after a suitable person has checked the law. Change these three fields:

```json
"status": "checked",
"checkedBy": "Name of the person who checked it",
"lastChecked": "2027-01-31"
```
