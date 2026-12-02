---
name: finish-task
description: Close the current task from docs/TASKS.md - run its verification, tick it, log it in docs/PROGRESS.md and propose a commit message. Run only when the user types /finish-task.
disable-model-invocation: true
---

# /finish-task

Close exactly one task (the "Next" task in `docs/PROGRESS.md`, or the task ID given as an argument).

1. Read the task's line in `docs/TASKS.md` and its **Done when** condition.
2. Run the verification that proves the condition (tests, PowerShell commands, `kubectl`/`helm`/`terraform validate` checks). Show the exact commands and their output. If anything fails, stop here, report it, and do not tick the task.
3. If a step can only be verified by the user (e.g. a GitHub or AWS console check), list what they must check and ask them to confirm before ticking.
4. Tick the task `[x]` in `docs/TASKS.md`. Do not edit any other task's text.
5. Update `docs/PROGRESS.md`:
   - Rewrite the "Current state" block (priority, last completed, next task, blockers).
   - Add a log entry at the top of "Log": date, task ID and title, what was done, files touched, verification commands and results, decisions, notes for next session.
6. If a real design decision was made, draft an ADR in `docs/decisions/` (next number) and mark it Proposed until the user approves it.
7. Check `git status` and confirm no `.env`, `*.pem`, `*.tfstate` or other secret files are staged or untracked-but-unignored.
8. Suggest a commit message that follows the CLAUDE.md commit rule:
   - Format: `T-<P>.<n>: <what changed>` (or `docs: …` / `chore: …` for non-task work).
   - Imperative mood, under 72 characters. Say what changed, never "update files" or "fix stuff".
   - One task per commit. Add a short body (2–4 lines) only if the reason isn't obvious.
   - Example: `T-2.3: add Express server with /api/health endpoint`
   - Never add Co-Authored-By, 'Generated with Claude Code', or any other AI attribution or trailer to commit messages or PR descriptions. The commit message is only the subject line (and an optional short body).

   Do not commit or push unless the user asks.
