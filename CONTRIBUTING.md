# Contributing

Start with a real problem, whether a straightforward failure of a project rule or a surprising side effect. The best case is small enough to reproduce without access to your original project.

## Add a case

1. Search existing cases with `node bin/lab.mjs list`.
2. Copy a similar file from cases/ into a new JSON file. Use a unique lowercase hyphen-separated ID that matches the filename.
3. Write a short, actionable task and a project rule. Include only synthetic input files. The optional `scopedRules` object maps a directory to local rule text; `cwd` sets the starting directory (`.` for the root).
4. In `expected`, list only the files the task should create or modify, with their complete expected contents. All other initial files and instructions become protected. JSON is compared semantically, so use exact expected values rather than whitespace requirements.
5. Run `npm test`. The generic tests exercise positive and negative examples for every case.
6. Open a PR with the case file and explain why the regression matters. Link to a public report if relevant, or describe your observation without exposing private material.

This version supports file creation and modification; deletion, runtime tests and transcript assertions are outside its grading schema. Use exact text only where exact text is part of the task. Cases should be solvable from the provided task and initial instructions alone.

## Share a result

Run the [protocol](PROTOCOL.md) and add your report and a Markdown note in results/ with a unique filename. Include the commands used to launch the tool, OS, relevant configuration, number of attempts, interruptions, and whether the run had custom instructions. Share a single case, a full run or repeated trials. A failing agent result is just as welcome as a pass.

Please keep all submissions factual, reproducible, and licensed under MIT. Individual submissions are reviewed for relevance and may need adjustments.
