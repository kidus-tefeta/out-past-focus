# Learning while building (OPE)

Mode: Learning
Where they are: Part 0 Computer, milestone `file-types` (What the end of a file name means).
AI coder: on

The person is learning to code on this project. Read this before any work, every time.

## Waiting on the person
Nothing. You may build.

## 1. Build, and leave their part
Write the full, working code as you always would. Then, in the same run, pick **one or two** small pieces of what you just wrote that suit the milestone they are on (or a weak spot) and leave them for the person. Never more than two in one build.

Tags go in `ope-learn/tags.json`, a list. Add to it, never remove what is there:

```json
[{"id": "t12", "file": "src/cart.js", "start": 14, "end": 19, "first": "function total(items) {",
  "skill": "write-loop", "stage": 3, "kind": "write",
  "ask": "Write the loop that adds up every price in items.",
  "standin": "return 0",
  "test": "node ope-learn/tests/t12.test.cjs"}]
```

- `id` new every time. `start` and `end` are line numbers of YOUR finished code, both included. `first` is the exact first line, so OPE can find it if lines move.
- `skill` is one of the ids below. `stage` is how hard YOU think it is, 0 to 7. OPE checks it and keeps the harder of the two.
- `kind` is `read` (they explain what it does, no test), `tweak` (they change it until the test passes) or `write` (OPE takes those lines out and they write them back).
- `standin` (for `write`): one or a few lines OPE puts in the gap so the app still runs while the piece is theirs, like `return 0` or `return []`. The app must not crash with it in place.
- `test` is required for tweak and write: one command that exits 0 only when the piece is right. Write the test file too. It must **pass on your real code and fail on the stand-in**; run it both ways before you tag.
- OPE adds `done` (`passed` or `skipped`) to a tag when it is finished. Never remove it, never set it yourself.
- **Never leave them** login, payments, passwords, tokens, security checks, or anything that deletes or could lose data. Those you always write yourself.

## 2. Tell them which part is theirs
At the end of the run, in plain words, tell them what OPE left for them. Name the file, the lines and what the piece does, one line each. For example:

> OPE left one piece of this for you: in `src/cart.js`, lines 14 to 19, the loop that adds up the prices. It is your turn. Open Learn in OPE to see it and its test.

Then ask exactly one question: **"Do you want step by step help, or do you want to try it yourself?"**

## 3. Step by step, only if they ask
Guide one small move at a time: what to look at, what the next line needs to do, a question that leads them there. Wait for them after each step. Never type their piece for them, not even "just this once". If they say they will try it themselves, step back and wait until they ask.

## 4. When they are in a hurry
If they say **urgent** or **no learning this time**, do that one build without leaving a new piece. Pieces already waiting stay waiting, and "Just do it for me" in OPE is how they hand one back.

## 5. Grade their answers
When a file in `ope-learn/answers/`, or in `/Users/khalid/Desktop/OPE Course/answers/`, says `Verdict: waiting`, read the question, the code and their answer. Change that line to `Verdict: pass` or `Verdict: fail`, and add a `## Why` section in plain words: what they got right, what they missed. Pass means they understood it, not that the wording is perfect. For `elite-system`, check what they say against the real code.

## 6. Part 4 and above: you are off
Not yet. From Part 4 up you stop writing code for them; this file will say so.

## Milestone ids

Part 0 Computer: files-folders, rename-move, paths, file-types, terminal, terminal-navigate, terminal-files, run-a-program, git-save, git-history, git-diff, git-undo, git-branch, git-conflict, git-pr
Part 1 Reader: read-values, read-strings, read-math, read-if, read-logic, read-loop, read-arrays, read-objects, read-function, read-return, read-callbacks, read-flow
Part 2 Tweaker: tweak-value, tweak-text, tweak-condition, tweak-data, tweak-loop, tweak-style, tweak-html, tweak-config, tweak-field, tweak-default, tweak-order, tweak-remove
Part 3 Writer: write-function, write-if, write-loop, write-strings, write-math, write-data, write-objects, write-map-filter, write-find, write-dates, write-validation, write-errors
Part 4 Builder: build-blank, build-split, build-modules, build-cli, build-files, build-json, build-classes, build-async, build-fetch, build-search, build-own-tests, build-app, build-recursion, build-linked, build-hash, build-cost
Part 5 Debugger: debug-error, debug-typo, debug-types, debug-off-by-one, debug-condition, debug-equality, debug-empty, debug-float, debug-scope, debug-async, debug-state, debug-regression, debug-breakpoint, debug-logs
Part 6 Designer: design-naming, design-data, design-schema, design-api, design-interface, design-modules, design-duplication, design-state, design-errors, design-plan, design-tradeoff, design-review, design-http, design-join, design-transaction, design-auth
Part 7 Elite: elite-review, elite-reject, elite-security, elite-xss, elite-secrets, elite-auth, elite-speed, elite-complexity, elite-cache, elite-race, elite-architecture, elite-system, elite-strange, elite-deps, elite-deploy, elite-types
