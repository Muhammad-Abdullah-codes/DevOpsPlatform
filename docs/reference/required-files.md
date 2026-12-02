# What to Put in Your FYP Folder Before Your First Claude Code Session

Before you write any code, set up three layers: a short root **`CLAUDE.md`** (Claude Code loads it every session), a **`docs/` folder** that turns your ChatGPT plan into separate spec files (requirements, architecture, task checklist, progress log), and a committed **`.claude/settings.json`** with the few rules Claude must never break. Prompts and `CLAUDE.md` are only guidance that Claude weighs. Settings, hooks and tests are rules the tool enforces.\[1\] Claude will stay on plan when the plan is written down in files it re-reads, the work comes in small checked tasks, and git records every step.

## TL;DR
- **Minimum setup (official):** a `CLAUDE.md` under 200 lines that points to your docs instead of copying them, plus `.claude/settings.json` with deny rules for secrets such as `.env`. Optional extras are `.claude/rules/`, `.claude/skills/` (custom slash commands now live here), `.claude/agents/` (for example a read-only reviewer), hooks inside `settings.json`, and `.mcp.json`.
- **Planning docs (Anthropic's long-running-agent pattern plus common practice):** for an FYP the essentials are `docs/PRD.md` (scope), `docs/ARCHITECTURE.md` (stack, structure, data model), `docs/TASKS.md` (a phased checklist with acceptance criteria) and `docs/PROGRESS.md` (a log Claude updates after every task). API spec, conventions, testing strategy and decision records (ADRs) help but are optional.
- **Workflow that prevents drift:** one task per session. Plan mode first, approve the plan, implement, run tests, update `PROGRESS.md`, commit, then `/clear`. If something must *always* or *never* happen, make it a hook or deny rule rather than a capitalised line in `CLAUDE.md`.

---

## Key Findings

1. **`CLAUDE.md` is guidance, not enforcement.** Anthropic's memory docs say Claude "treats CLAUDE.md files and auto memory as context. They aren't enforced configuration," and to block an action regardless of what Claude decides you should use a hook instead.\[2\] The best-practices page divides instructions into two kinds. Non-deterministic ones are your prompt, `CLAUDE.md` and skills. Deterministic ones are hooks, deny rules and managed settings, which "Claude Code applies every time, no matter what the model decided to do."\[3\]

2. **Short beats complete.** The official target is "under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence."\[2\] Practitioners go further: HumanLayer's "Writing a good CLAUDE.md" (Kyle, November 2025) recommends under 300 lines and keeps its own root file under 60, reasoning that frontier models reliably follow only about 150–200 instructions and Claude Code's system prompt already uses about 50 of them. Anthropic suggests asking of each line, "Would removing this cause Claude to make mistakes?"\[4\]

3. **Imports don't save context.** `@path` imports pull in whole files, and per the docs imports "help you organize a long file but don't reduce its context cost."\[2\]\[5\] The fix is *progressive disclosure*: list your docs by path and tell Claude when to read each one. This is community practice (HumanLayer),\[6\]\[7\] but it matches Anthropic's guidance to move part-specific instructions into path-scoped rules or skills.

4. **A greenfield FYP is exactly where planning docs earn their keep.** The current official docs list "Describe your architecture and file layout in CLAUDE.md" as old advice, because "Claude reads the repo itself."\[3\] Before you write code there is no repo for Claude to read. Your architecture, scope and decisions are "information that was never in the repo," which is exactly what the docs say to write down.\[3\] Once code exists, the docs become the reference Claude checks against.

5. **Anthropic's own fix for drift across sessions is a feature list, a progress file and git.** In "Effective harnesses for long-running agents" (Anthropic Engineering, 26 November 2025), an initializer agent creates "an init.sh script, a claude-progress.txt file that keeps a log of what agents have done, and an initial git commit," plus a feature list (over 200 features for a claude.ai clone, all "initially marked as 'failing'"). Each later session reads the progress file and git log, picks one unfinished feature, implements and tests it, then commits and updates the notes. The post says the key insight was "finding a way for agents to quickly understand the state of work when starting with a fresh context window."\[8\]

6. **Several things have changed since most tutorials were written (as of December 2026):**
   - The `#` quick-memory shortcut was removed in v2.0.70 ("tell Claude to edit your CLAUDE.md instead").\[9\]
   - Custom slash commands have merged into skills. `.claude/commands/` still works,\[10\] but the docs say "For a new command, use a skill."\[11\]
   - Interactive terminal and VS Code sessions now start in **auto mode** by default (v2.1.283+).\[12\]\[13\]\[14\]
   - Claude Code reads `AGENTS.md` when there is no `CLAUDE.md` (v2.1.277+).\[2\]\[15\]\[16\]
   - `/doctor prompt-audit` (v2.1.283+) checks your instruction files for stale or contradictory content.\[2\]\[17\]\[18\]

---

## Details

### Part 1 — Official Claude Code configuration and memory files

#### 1.1 The CLAUDE.md family (official)

| File | Location | Purpose | Commit to git? |
|---|---|---|---|
| Project `CLAUDE.md` | `./CLAUDE.md` or `./.claude/CLAUDE.md` | Team-shared project instructions: build/test commands, conventions, architecture decisions, workflows | Yes\[19\]\[20\] |
| `CLAUDE.local.md` | project root | Your private, project-specific preferences | No. Add it to `.gitignore`\[11\] |
| User `CLAUDE.md` | `~/.claude/CLAUDE.md` | Personal preferences for all your projects | N/A (home folder)\[19\]\[20\] |
| Subdirectory `CLAUDE.md` | e.g. `backend/CLAUDE.md` | Rules for one part of the codebase | Yes |
| Managed policy | OS-level path set by IT | Organisation-wide rules | N/A\[21\]\[22\] |

**How they load (official):**
- Claude Code loads `CLAUDE.md` and `CLAUDE.local.md` from your working directory and every directory above it, at launch.\[2\]
- The files are concatenated rather than overriding one another. Files closer to where you launched are read last, and within each directory `CLAUDE.local.md` comes after `CLAUDE.md`.\[2\]
- `CLAUDE.md` files in *subdirectories* load on demand, the first time Claude reads or edits a file in that subdirectory.\[2\]\[23\]
- Block-level HTML comments (`<!-- ... -->`) are stripped before injection, so you can leave notes for humans at no context cost.\[2\]
- To check what loaded, run `/context all` and look under **Memory files**.\[2\]

**Imports with `@path` (official):**
- Writing `@docs/ARCHITECTURE.md` anywhere in `CLAUDE.md` expands that file into context at launch.\[2\]\[22\]
- Relative paths resolve from the importing file. Imports can nest up to **four hops** deep.\[2\] Some community guides say five,\[24\] but the current official page says four.\[20\]\[22\]\[23\]\[25\]
- Paths inside backticks or code blocks are *not* imported, so writing `` `docs/ARCHITECTURE.md` `` is a plain mention.\[2\]
- Imports from outside the project trigger a one-time approval dialog.\[2\]\[23\]
- **Practical rule for your FYP:** `@`-import only small files Claude needs every session. Mention large docs by path (in backticks) with a "read this when…" instruction.

**`/init` (official):** generates a starting `CLAUDE.md` by analysing your codebase.\[22\] If one already exists, it suggests improvements rather than overwriting. Setting `CLAUDE_CODE_NEW_INIT=1` gives an interactive multi-phase flow that can also set up skills and hooks, asks follow-up questions, and shows a proposal before writing.\[2\] On an empty FYP repo, `/init` has little to analyse, so write your `CLAUDE.md` from the template below and use `/init` later to suggest improvements. HumanLayer goes further and argues you should not auto-generate `CLAUDE.md` at all (a community opinion).\[26\]

**The `#` shortcut and editing memory:** the `#` shortcut no longer exists. It was removed in v2.0.70 in December 2025.\[23\] Today you can:
- run `/memory` to list and open your memory files in an editor (and toggle auto memory), or\[2\]\[20\]\[22\]
- tell Claude "add this to CLAUDE.md". Asking Claude simply to "remember" something saves it to *auto memory*, not `CLAUDE.md`.\[21\]

**Auto memory (official, on by default):**
- Claude writes its own notes to `~/.claude/projects/<project>/memory/`.\[2\]\[11\]\[27\]
- The first 200 lines or 25KB of `MEMORY.md` load each session.\[2\]\[11\]\[23\]
- These notes are **machine-local and not in git**,\[2\] so they can't replace a progress file inside your repo.\[22\]
- To turn auto memory off for a project, set `"autoMemoryEnabled": false`.\[2\]

**AGENTS.md:** since v2.1.277, Claude Code reads `AGENTS.md` if there is no `CLAUDE.md`. If you also use Cursor or Codex, keep shared rules in `AGENTS.md` and put `@AGENTS.md` at the top of `CLAUDE.md`.\[2\] If you only use Claude Code, `CLAUDE.md` alone is fine.\[25\]\[28\]

#### 1.2 The `.claude/` directory (official)

The official ".claude directory" page says most users only edit `CLAUDE.md` and `settings.json`, and "the rest of the directory is optional."\[11\]

| Path | What it does | Commit? | FYP priority |
|---|---|---|---|
| `.claude/settings.json` | "Permissions, hooks, env vars, model defaults… Unlike CLAUDE.md, which Claude reads as guidance, these are enforced." | Yes | **Essential**\[11\] |
| `.claude/settings.local.json` | Your personal overrides. Clicking "don't ask again" saves rules here. Ranks above `settings.json` | No | Auto-created\[11\] |
| `.claude/rules/*.md` | Topic rule files. Add a `paths:` frontmatter field and the rule only loads when Claude touches matching files | Yes | Useful\[11\] |
| `.claude/skills/<name>/SKILL.md` | Reusable procedures, run as `/name` or picked up by Claude when relevant | Yes | Useful\[11\] |
| `.claude/commands/*.md` | Legacy single-file slash commands, "same mechanism as skills" | Yes | Use skills instead\[11\] |
| `.claude/agents/*.md` | Subagent definitions with their own prompt and tool list | Yes | Optional (reviewer)\[11\] |
| `.claude/output-styles/`, `.claude/workflows/`, `.claude/agent-memory/` | Advanced: output styles, saved workflows, subagent memory | Yes | Skip for now |
| `.mcp.json` (project root) | Team-shared MCP servers. Claude Code asks each person to approve them | Yes | Optional\[11\] |
| `.worktreeinclude` (root) | Gitignored files (e.g. `.env`) to copy into new worktrees | Yes | Skip for now\[11\] |

**Permissions (official).** Rules sit in three lists, `allow`, `ask` and `deny`, and **deny always wins**.\[29\]\[30\]\[31\] Deny rules hold in every permission mode, including auto and `bypassPermissions`.\[3\] The official example:

```json
{
  "permissions": {
    "allow": ["Bash(pnpm tsc --noEmit)"],
    "ask": ["Bash(git push *)"],
    "deny": ["Read(./.env)", "Read(./.env.local)", "Read(./secrets/**)"]
  }
}
```

Know the limits:
- The `Read` rule also covers some Bash commands, such as `cat .env`, but not a script that opens the file itself.\[3\]\[32\]
- For an OS-level boundary, turn on the sandbox with `/sandbox`.\[3\]
- Community gotchas: a broad `Read(./.env.*)` also blocks your `.env.example`, and settings files must be strict JSON (no comments, no trailing commas), or Claude Code skips the whole file.\[33\]\[34\]

**Hooks (official).** Hooks live under a `"hooks"` key in `settings.json` and run your commands at fixed points in a session.\[35\] Two official patterns fit an FYP well.

A `PostToolUse` formatter that runs after every Edit/Write:\[3\]

```json
{ "hooks": { "PostToolUse": [ { "matcher": "Edit|Write",
  "hooks": [ { "type": "command", "command": "f=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown \"$f\"" } ] } ] } }
```

A `Stop` hook that won't let Claude finish while a check fails. Exit code 2 sends it back to work, and after eight blocks in a row Claude Code lets the turn end:\[3\]

```json
{ "hooks": { "Stop": [ { "hooks": [ { "type": "command", "command": "pnpm tsc --noEmit 1>&2 || exit 2" } ] } ] } }
```

Anthropic's advice: "If you keep adding emphasis to a CLAUDE.md line and Claude still misses it, that's a sign the line belongs in a hook". But keep the set of enforced rules small.\[3\]

**Skills vs. commands (official).** "Custom commands have been merged into skills." Both `.claude/commands/review.md` and `.claude/skills/review/SKILL.md` create `/review`, and if both exist the skill wins.\[36\]\[37\] For a skill with side effects, add `disable-model-invocation: true` so it runs only when you type it.\[3\]\[11\]

**Subagents (official).** A subagent is a Markdown file in `.claude/agents/` with `name` and `description` frontmatter, plus an optional `tools` and `model`.\[11\]\[38\] Anthropic's own example is a read-only reviewer that checks your diff against the spec:\[3\]

```markdown
---
name: reviewer
description: Reviews changed files against the spec they were built from. Use after implementing a feature.
tools: Read, Grep, Glob
---
You're reviewing code you didn't write. Compare the changed files against the spec you're given,
check that every requirement is implemented and the listed edge cases have tests,
and report only the gaps that affect correctness. Skip style.
```

**MCP (official).** `claude mcp add --scope project …` writes a server into `.mcp.json` at the repo root.\[39\] Most FYPs don't need MCP on day one. Add one later if you need a database or browser tool. Never put secrets directly in a committed `.mcp.json`.\[40\]

#### 1.3 Plan mode and how planning docs interact with it (official)

- **Entering plan mode:** press `Shift+Tab` until the status bar shows `⏸ plan mode on` (from auto mode it takes three presses), prefix a prompt with `/plan`, or launch with `claude --permission-mode plan`. On Windows, if `Shift+Tab` skips plan mode, `Alt+M` is the workaround documented in Anthropic's claude-code GitHub issue #5885, which followed Windows `Shift+Tab` bug reports #3368 and #3390.
- **What it does:** Claude reads and explores but "Claude Code blocks edits until you approve a plan." Approving switches to the mode you choose, and editing begins.\[12\]
- **Make plan mode the project default:** set `"permissions": {"defaultMode": "plan"}` in `.claude/settings.json`. Project settings accept every mode except `auto` and `bypassPermissions`.\[41\]\[42\] The VS Code extension does **not** read project settings for its starting mode.\[12\]
- **Keep plans in your repo:** plans are saved as Markdown in `~/.claude/plans/` by default and are cleaned up after `cleanupPeriodDays` (default 30).\[11\]\[43\]\[44\] Setting `"plansDirectory": "./docs/plans"` keeps them in the project, versioned with your code.\[44\]\[45\] The path must be inside the project or the setting is ignored.\[46\]\[47\]\[48\]
- **How plans relate to your docs:** your `docs/TASKS.md` is the *long-term* plan for the whole project. Plan mode produces a *short-term* plan for one task. Start each plan-mode prompt by naming the task ID and asking Claude to check its plan against `docs/PRD.md` and `docs/ARCHITECTURE.md`. If the plan contradicts the docs, fix the plan, or deliberately update the doc and record why.

#### 1.4 What's new or changed (late 2026)

| Change | Version | Why it matters to you |
|---|---|---|
| `#` memory shortcut removed | v2.0.70 (Dec 2025) | Ignore old tutorials. Use `/memory` or ask Claude to edit `CLAUDE.md` |
| Custom commands merged into skills | v2.1.3 (Jan 2026; official release note: "Merged slash commands and skills, simplifying the mental model with no change in behavior") | Put new slash commands in `.claude/skills/` |
| `plansDirectory` setting | v2.1.9 | Keep plan files in your repo\[43\]\[49\] |
| `AGENTS.md` read when there is no `CLAUDE.md` | v2.1.277 (Sept 2026) | Optional cross-tool file\[15\]\[50\] |
| `/doctor prompt-audit` | v2.1.283 | Finds stale paths, outdated advice and contradictions in your instruction files\[18\]\[51\] |
| Auto mode is the default start mode | v2.1.283–2.1.284 | A classifier approves actions instead of you. Switch to plan or manual if you want to review everything\[52\]\[53\] |
| `/code-review` follows `REVIEW.md` files | v2.1.333–2.1.334 (Dec 2026) | Optional. Lets you give the reviewer project-specific criteria\[54\] |
| `/goal <condition>` | v2.1.139 (May 2026) | Claude keeps working until a stated condition is met, e.g. "all tests in tests/auth pass"\[55\]\[56\] |

Version numbers marked "per community sources" were not checked line by line against the official changelog.

---

### Part 2 — Planning and spec documents to keep in `docs/`

Apart from Anthropic's progress-file and feature-list pattern and its `SPEC.md` interview pattern, these files are **community convention**. Spec-driven-development toolkits (GitHub Spec Kit, Kiro-style `requirements.md`/`design.md`/`tasks.md`) all converge on the same shape.\[57\] Here is how to scale it for an FYP:

| File | Contains | FYP status |
|---|---|---|
| `docs/PRD.md` (requirements and scope) | Problem statement, target users, numbered functional requirements (FR-1…), non-functional requirements, **explicit out-of-scope list**, success criteria | **Essential** |
| `docs/ARCHITECTURE.md` | System overview diagram (text or Mermaid), components and responsibilities, **tech stack with pinned versions**, folder structure, data flow, key constraints | **Essential** |
| `docs/TASKS.md` (implementation plan) | Phases, each with small tasks (T-1.1…), each linked to requirement IDs, with acceptance criteria and a `[ ]` checkbox | **Essential** |
| `docs/PROGRESS.md` | "Current state" summary at the top, then a dated log per task: what was done, files touched, test results, open issues, next task | **Essential** |
| `docs/DATA_MODEL.md` | Entities, fields and types, relationships, constraints, migrations policy | Essential if you have a database (it can be a section of ARCHITECTURE.md) |
| `docs/API.md` | Endpoints, request/response shapes, error format, auth (or an `openapi.yaml`) | Essential if you have a backend API |
| `docs/CONVENTIONS.md` | Naming, error handling, layering rules (e.g. "no DB calls in routes"), and only rules a linter can't enforce | Recommended |
| `docs/TESTING.md` + Definition of Done | Test framework and commands, what needs unit vs integration tests, coverage expectation. DoD: tests pass, lint clean, requirement ID ticked, PROGRESS updated, committed | Recommended (the DoD can live in CLAUDE.md as 4–5 lines) |
| `docs/decisions/NNNN-title.md` (ADRs) | Title, status, context, decision, consequences and rejected alternatives. Superseded rather than edited\[58\] | Optional but valuable. It also feeds your FYP report's design-justification chapter |

**Why each one stops drift:**
- **PRD's out-of-scope list:** Claude's strongest drift is adding features nobody asked for. A written "NOT in scope" list gives you something concrete to point at.
- **ARCHITECTURE's pinned versions:** without them, Claude may pick a different library or major version mid-project.
- **TASKS acceptance criteria:** this is Anthropic's lesson on Claude marking "features as complete without proper testing". Each task needs a pass/fail condition. Anthropic stored its feature list as JSON with every feature initially failing, explaining that "the model is less likely to inappropriately change or overwrite JSON files compared to Markdown files." A Markdown checklist is simpler for a student, but if Claude starts rewriting your checklist, switch to a JSON feature list.
- **PROGRESS.md:** this is the hand-off note between sessions. Auto memory is machine-local\[2\] and conversation history is cleared, so this file plus `git log` is how a fresh session learns where you are.
- **ADRs:** Andrew Connell's repo built up 141 ADRs in about four months ("Architecture decision records as long-term memory for an AI coding agent", October 2026). He found that ADRs give the agent "the decision, the losing options, and the reasons, so it stops re-arguing settled choices."

---

### Part 3 — Workflow guidance

#### 3.1 Turning the ChatGPT conversation into files

1. **Get the whole conversation out.** Copy it, or use ChatGPT's data export. Keep the raw transcript *outside* the repo, or in `docs/archive/` with a header saying "Historical, not authoritative." A long, self-contradicting chat log is the worst possible instruction file.
2. **Ask ChatGPT, in the same conversation, to split the plan into separate Markdown files** using the skeletons below. Example prompt: *"Based on everything we agreed above, produce these files separately: PRD.md, ARCHITECTURE.md, DATA_MODEL.md, API.md, TASKS.md. Use the headings I give you. Where we changed our minds, use only the final decision. List any unresolved questions at the end of each file. Number requirements FR-1… and tasks T-1.1…, and link each task to its requirement IDs."*
3. **Put the files in `docs/` and commit them** before Claude Code writes anything: `git init`, then commit "docs: initial plan."
4. **Have Claude Code audit the plan in plan mode.** Example prompt: *"Read every file in docs/. Don't write code. List contradictions, missing decisions, unrealistic tasks, and requirements with no task. Then interview me until the gaps are resolved and update the docs."* This follows Anthropic's official "brainstorm with Claude first" pattern ("Interview me until you could write the spec, then write it to SPEC.md"), after which you "start a fresh session to build from it."\[3\]
5. **Write `CLAUDE.md` last**, so it points to docs that already exist.

#### 3.2 Make CLAUDE.md reference the docs, not duplicate them

- Keep each fact in **one** place. If the stack is in `ARCHITECTURE.md`, `CLAUDE.md` says "Stack and versions: see `docs/ARCHITECTURE.md` §2." It doesn't restate them, because duplicates drift apart and then contradict each other. Per the official docs, with contradictory instructions "Claude may pick one arbitrarily."\[2\]
- `@`-import only what is small and needed every session. Everything else gets a plain backticked path plus a trigger: "before touching the database, read `docs/DATA_MODEL.md`."
- Put area-specific rules in `.claude/rules/` with `paths:` (e.g. `backend/**`) so they load only when relevant.\[3\]\[11\]

#### 3.3 The per-task loop

1. **Start a fresh session**, or `/clear` after the last task. `/clear` "costs nothing" and stops the next task paying for the previous one's history.\[3\]
2. **Plan mode:** "Read `docs/PROGRESS.md` and `docs/TASKS.md`. Plan task **T-2.3 only**. Check the plan against `docs/PRD.md` and `docs/ARCHITECTURE.md`. List the files you'll touch and the tests you'll write."
3. **Review the plan.** Push back on anything outside the task, then approve. Claude starts implementing.
4. **Implement with a check.** "The single most useful line in your CLAUDE.md is the command that runs" your tests. Ask for *evidence*: the command run and its output.\[3\]
5. **Review.** Use `git diff`, the reviewer subagent ("have the reviewer compare this against T-2.3 and FR-4"), or `/code-review`.\[3\]
6. **Close the task.** Tick T-2.3 in `TASKS.md`, append to `PROGRESS.md`, write an ADR if a real decision was made, and **commit** with a message referencing T-2.3.\[59\]
7. **Steer early.** Watch the first minute. Press `Esc` to stop drift mid-action, and `/rewind` (or `Esc` twice) to roll back. After two failed corrections, `/clear` and write a better prompt. Checkpoints only track Claude's own file edits, so they "work alongside git rather than replacing it."\[3\]

#### 3.4 Common mistakes

- **Bloated `CLAUDE.md`:** pasting the whole plan in. Adherence drops as length grows (official).\[2\]
- **Vague rules:** "Keep files organized" instead of "API handlers live in `src/api/handlers/`" (the official example of a concrete rule).\[2\]
- **ALL-CAPS/IMPORTANT emphasis:** per the current docs, piling on emphasis "mostly makes Claude over-apply the rule." Make unbreakable rules hooks or deny rules instead.\[3\]
- **No tests or checks:** without a pass/fail signal "that makes you the test suite."\[3\]
- **No git, or giant commits:** you lose the cheapest undo and the session hand-off record. Commit after every task.
- **Huge tasks:** "build the backend" invites improvisation. Tasks should be small enough to plan, test and commit in one session.
- **Leaving secrets readable:** add deny rules *before* creating `.env`.
- **Stale docs:** if you change the design, update the doc in the same commit. Running `/doctor prompt-audit` now and then catches outdated or contradictory instructions.\[2\]\[60\]\[61\]
- **Following old tutorials:** the `#` shortcut, `.claude/commands/` as the main format, and the `/agents` wizard have all changed.\[62\]

---

### Part 4 — Templates

#### 4.1 Recommended folder tree (before development)

```
my-fyp/
├── CLAUDE.md                  # ≤ ~80 lines: index + rules (committed)
├── CLAUDE.local.md            # optional, personal, gitignored
├── README.md                  # human-facing overview
├── .gitignore                 # includes .env, CLAUDE.local.md, .claude/settings.local.json
├── .env.example               # variable names only, no real values
├── .claude/
│   ├── settings.json          # permissions (deny .env), plansDirectory, hooks
│   ├── rules/                 # optional, path-scoped
│   │   ├── backend.md         #   paths: ["backend/**"]
│   │   └── frontend.md        #   paths: ["frontend/**"]
│   ├── skills/                # optional
│   │   └── finish-task/SKILL.md   # /finish-task: tick TASKS, update PROGRESS, commit
│   └── agents/
│       └── reviewer.md        # optional read-only reviewer
├── docs/
│   ├── PRD.md                 # essential
│   ├── ARCHITECTURE.md        # essential (stack, versions, structure, data model)
│   ├── TASKS.md               # essential (phased checklist)
│   ├── PROGRESS.md            # essential (session log)
│   ├── DATA_MODEL.md          # if DB
│   ├── API.md                 # if API
│   ├── CONVENTIONS.md         # recommended
│   ├── TESTING.md             # recommended (+ Definition of Done)
│   ├── decisions/0001-record-architecture-decisions.md
│   └── plans/                 # plan-mode output (via plansDirectory)
├── src/                       # empty or minimal scaffold
└── tests/
```

#### 4.2 `.claude/settings.json` starter

```json
{
  "plansDirectory": "./docs/plans",
  "permissions": {
    "defaultMode": "plan",
    "allow": ["Bash(npm test *)", "Bash(npm run lint)", "Bash(git status)", "Bash(git diff *)", "Bash(git add *)", "Bash(git commit *)"],
    "ask": ["Bash(git push *)"],
    "deny": ["Read(./.env)", "Read(./.env.local)", "Read(./secrets/**)"]
  }
}
```

Swap `npm` for your stack's commands. Add a `Stop` or `PostToolUse` hook (examples in §1.2) once you have a working test or lint command. A Stop hook that runs tests before any tests exist will just block Claude.

#### 4.3 `CLAUDE.md` skeleton for an FYP

```markdown
# <Project name> — Final Year Project
One-line purpose: <what it does, for whom>.

## Source of truth (read before planning; do not contradict)
- Scope & requirements: `docs/PRD.md` (FR-x IDs; "Out of scope" list is binding)
- Architecture, stack & pinned versions, folder layout: `docs/ARCHITECTURE.md`
- Data model: `docs/DATA_MODEL.md` (read before any DB/schema change)
- API contract: `docs/API.md` (read before adding/changing endpoints)
- Task plan: `docs/TASKS.md` · Status: `docs/PROGRESS.md`
- Past decisions: `docs/decisions/` (check before changing architecture)

## Workflow
- Work on ONE task ID from docs/TASKS.md per session; start by reading docs/PROGRESS.md.
- Plan first; list files to touch and tests to add; wait for approval.
- If a task needs something not in the docs, stop and ask; propose a doc change, don't improvise.
- No new dependencies without asking; use the versions in ARCHITECTURE.md.
- Finish a task by: tests pass → tick task in TASKS.md → append to PROGRESS.md → commit "T-x.y: <summary>".
- If you made a real design decision, draft an ADR in docs/decisions/.

## Commands
- Install: <cmd> · Run dev: <cmd>
- Test all: <cmd> · Test one file: <cmd>
- Lint/typecheck: <cmd>

## Conventions (only what differs from defaults)
- <e.g. Business logic lives in backend/services/, never in route handlers>
- <e.g. Use the error helper in backend/lib/errors.py; never return raw exceptions>

## Definition of Done
- Acceptance criteria in TASKS.md met · tests added and passing · lint clean · docs updated if behaviour changed · committed.
```

#### 4.4 Doc skeletons

**`docs/PRD.md`**
```
# PRD — <Project>
1. Problem & motivation
2. Target users / personas
3. Objectives & success criteria (measurable; align with FYP marking scheme)
4. Functional requirements (FR-1 … FR-n, each one sentence, MoSCoW priority)
5. Non-functional requirements (performance, security, accessibility, platforms)
6. Out of scope (explicit list)
7. Assumptions & constraints (deadline, hardware, budget, supervisor requirements)
8. Open questions
```

**`docs/ARCHITECTURE.md`**
```
# Architecture
1. Overview (diagram in Mermaid/ASCII + 3–5 sentence description)
2. Tech stack with pinned versions (language, framework, DB, test tools, hosting)
3. Components & responsibilities (one paragraph each)
4. Folder structure (tree + what belongs where)
5. Data flow for 2–3 key user journeys
6. Data model summary (or link DATA_MODEL.md)
7. Cross-cutting: auth, error handling, logging, config/secrets
8. Constraints & known risks
```

**`docs/TASKS.md`**
```
# Implementation Plan
## Phase 0 — Setup
- [ ] T-0.1 Scaffold project per ARCHITECTURE §4 | Req: — | Done when: app runs, test cmd runs (0 tests OK)
## Phase 1 — <Core feature>
- [ ] T-1.1 <small task> | Req: FR-1 | Done when: <observable, testable criterion>
- [ ] T-1.2 …
## Phase 2 — <Next feature> …
## Phase N — Polish, evaluation, report support
```

**`docs/PROGRESS.md`**
```
# Progress
## Current state (keep ≤10 lines; overwrite each session)
- Phase: 1 · Last completed: T-1.2 · Next: T-1.3
- Known issues / blockers: …
## Log (newest first)
### 2026-12-05 — T-1.2 <title>
- Done: … · Files: … · Tests: <cmd> → 14 passed
- Decisions/ADRs: … · Notes for next session: …
```

---

## Recommendations — checklist before your first coding session

1. **Install and update Claude Code**, and run `claude --version`. Many behaviours described here depend on v2.1.28x or later.
2. **Create the repo:** `git init`. Add `.gitignore` (with `.env`, `CLAUDE.local.md`, `.claude/settings.local.json`) and `.env.example`.
3. **Export the ChatGPT plan** and have it split into `PRD.md`, `ARCHITECTURE.md`, `TASKS.md` (plus `DATA_MODEL.md` and `API.md` if relevant), using the skeletons above.
4. **Create `docs/PROGRESS.md`** with "Phase 0, next: T-0.1", and `docs/decisions/0001-…md` recording your stack choice.
5. **Create `.claude/settings.json`** with deny rules for secrets, plus `plansDirectory` and (optionally) `defaultMode: "plan"`.
6. **Write `CLAUDE.md`** from the skeleton. Keep it under about 80 lines, point to the docs, and fill in real commands once scaffolded.
7. **Commit everything:** "docs: project plan and Claude Code config."
8. **First session (plan mode):** have Claude audit the docs for gaps and contradictions and interview you. Update the docs and commit.
9. **Run `/context all`** to confirm `CLAUDE.md` loaded, and `/permissions` to confirm the deny rules.
10. **New session:** do T-0.1 (scaffold) using the per-task loop, then add the real test and lint commands to `CLAUDE.md`. Optionally add a `Stop` hook for lint or tests.
11. **Optionally add** the reviewer subagent and a `/finish-task` skill once the loop feels repetitive. Re-run `/doctor prompt-audit` every few weeks.

---

## Caveats

- **Claude Code changes fast.** Version numbers above come from the official docs and changelog as of 1–2 December 2026. A few (the `plansDirectory` fixes) come from secondary sources quoting the changelog. Check `/help` and the docs if something behaves differently.
- **Official vs. community:**
  - *Official:* the `CLAUDE.md` mechanics, settings, permissions, hooks, skills, subagents, plan mode, `plansDirectory`, the SPEC.md interview pattern, and the progress-file/feature-list pattern (Anthropic engineering blog).
  - *Community convention:* the specific `docs/` file names, PRD/ADR formats, progressive disclosure with an `agent_docs/` folder, and the "<60 lines" target.\[7\]\[63\]\[64\]
- **Some official guidance pulls in different directions.** Anthropic now says Claude can infer architecture from code.\[3\] That is true once code exists, but your FYP starts empty, so the docs matter most early on. Trim `CLAUDE.md` as the codebase grows to speak for itself.
- **Auto mode is the default.** A classifier approves most actions for you.\[12\]\[13\] That suits speed, but while you're learning the codebase, plan or manual mode keeps you in the loop. Deny rules apply in every mode.\[12\]
- **Academic integrity:** check your university's policy on AI-assisted coding and disclose Claude Code use as required. The `PROGRESS.md` log and ADRs double as evidence of your own design decisions. This is general advice, not drawn from Anthropic sources.

## Sources

1. [Claude Code Best Practices: What Anthropic Recommends Now, Plus a Repo We Tested (2026)](https://fastero.com/blog/claude-code-best-practices)
2. [How Claude remembers your project - Claude Code Docs](https://code.claude.com/docs/en/memory)
3. <https://code.claude.com/docs/en/best-practices>
4. [Claude Code Best Practices From Anthropic’s Own Docs - DEV Community](https://dev.to/abdullah_almania_be4b69d4/claude-code-best-practices-from-anthropics-own-docs-2n04)
5. [claude-code-docs/content/en/docs/claude-code/memory.md at main · thevibeworks/claude-code-docs · GitHub](https://github.com/thevibeworks/claude-code-docs/blob/main/content/en/docs/claude-code/memory.md)
6. [Writing a good CLAUDE.md](https://www.humanlayer.dev/blog/writing-a-good-claude-md)
7. [Writing a good CLAUDE.md](https://rajrajhans.com/bookmarks/175/)
8. [Engineering at Anthropic](https://anthropic.com/engineering/effective-harnesses-for-long-running-agents)
9. [agents-md README references the # memory shortcut removed in 2.0.70 · Issue #95540 · anthropics/claude-code · GitHub](https://github.com/anthropics/claude-code/issues/95540)
10. [Extend Claude with skills - Claude Code Docs](https://code.claude.com/docs/en/skills)
11. <https://code.claude.com/docs/en/claude-directory>
12. [Choose a permission mode - Claude Code Docs](https://code.claude.com/docs/en/permission-modes)
13. [Claude Code auto mode: the new default · SSD Nodes](https://www.ssdnodes.com/learn/claude-code-auto-mode-permissions)
14. [Claude Code auto mode is now the default: admin controls](https://www.highcircl.com/en/blog/claude-code-auto-mode-default-model-controls)
15. [Your Agent Instructions Now Work in Claude Code via AGENTS.md](https://www.neoteric.no/blog/claude-code-agents-md-support)
16. [CLAUDE.md vs AGENTS.md in Claude Code (2026 Guide)](https://www.ayautomate.com/blog/claude-md-vs-agents-md)
17. [Claude Code Added /doctor prompt-audit. It's a Different Command Than /claude-api prompt-audit (2026) — The Prompt Shelf](https://thepromptshelf.dev/blog/claude-code-doctor-prompt-audit-vs-claude-api-2026/)
18. [Claude Code Prompt Audit Command: How /doctor prompt-audit Works (2026)](https://juliangoldieaiautomation.com/blog/claude-code-prompt-audit-command/)
19. [Claude Code overview - Claude Code Docs](https://code-install.com/index)
20. [Claude Code Memory: End Repetitive Context Setup](https://claudefa.st/blog/guide/mechanics/memory-optimization)
21. [claude-howto/02-memory/README.md at main · luongnv89/claude-howto · GitHub](https://github.com/luongnv89/claude-howto/blob/main/02-memory/README.md)
22. [Claude Code Memory: How CLAUDE.md Actually Works](https://past.dev/blog/claude-code-memory)
23. [Claude Code Memory: CLAUDE.md, Auto Memory & MCP (2026)](https://ivgraph.com/journal/claude-code-memory/)
24. [The Ultimate Guide to CLAUDE.md in 2026](https://www.buildcamp.io/guides/the-ultimate-guide-to-claudemd)
25. [The Complete Guide to AI Agent Memory Files (CLAUDE.md, AGENTS.md, and Beyond)](https://hackernoon.com/the-complete-guide-to-ai-agent-memory-files-claudemd-agentsmd-and-beyond)
26. [ai-instruction-file-collection/coding-agents/humanlayer-writing-a-good-CLAUDE-md.md at main · keebarber/ai-instruction-file-collection · GitHub](https://github.com/keebarber/ai-instruction-file-collection/blob/main/coding-agents/humanlayer-writing-a-good-CLAUDE-md.md)
27. [CLAUDE.md and AGENTS.md files: how to write and share them](https://www.cubic.dev/blog/claude-md-agents-md)
28. [Claude Code Adds AGENTS.md Fallback, Cutting Instruction File Sprawl](https://devops.com/claude-code-adds-agents-md-fallback-cutting-instruction-file-sprawl)
29. [Claude Code Permissions: settings.json Allow, Deny, Ask](https://www.developersdigest.tech/blog/claude-code-permissions-settings-guide)
30. [Claude Code settings.json: locations, examples, deny rules](https://scalably.io/blog/claude-code-settings-json)
31. [Claude Code permission rules: how allow and deny actually match](https://claudefolio.com/blog/claude-code-permission-rules-allow-and-deny-syntax)
32. [Claude Code settings.json Example: Allow, Ask and Deny Rules](https://www.matthewswong.com/en/learn/claude-code-tips/claude-code-permissions-settings/)
33. [Stop Claude Code from reading your .env with three deny rules - DEV Community](https://dev.to/vildandenai/stop-claude-code-from-reading-your-env-with-three-deny-rules-24bl)
34. [How to Make Claude Code Ignore .env, node\_modules and Other Folders](https://aiparabellum.com/how-to-make-claude-code-ignore-env-node-modules/)
35. [Claude Code hooks: a practical guide (with real config)](https://scalably.io/blog/claude-code-hooks-guide)
36. [claude-howto/01-slash-commands/README.md at main · luongnv89/claude-howto · GitHub](https://github.com/luongnv89/claude-howto/blob/main/01-slash-commands/README.md)
37. [Claude Code Skills and Slash Commands Explained · Devventa](https://www.devventa.com/ai-coding-assistants/claude-code-skills)
38. [Claude Code Subagents: 6 Free Agents + Frontmatter Reference](https://techpotions.com/products/claude-code-subagents)
39. [How to choose an MCP server scope in Claude Code](https://nirmata.com/2026/12/01/how-to-choose-an-mcp-server-scope-in-claude-code/)
40. [Claude Code MCP Scopes: 4 Layers, Not 3 (Precedence + Paths)](https://informgrowth.com/blog/claude-code-mcp-scopes-reference)
41. [Auto mode is now Claude Code's default: what the classifier approves, and how to switch back - DEV Community](https://dev.to/rulestack/auto-mode-is-now-claude-codes-default-what-the-classifier-approves-and-how-to-switch-back-4j2j)
42. [Claude Code 2.1.227 to 2.1.305: August–October 2026 Roundup - ClaudeWorld](https://claude-world.com/articles/claude-code-august-october-2026-roundup/)
43. [Claude Code's plansDirectory setting, explained](https://flanner.io/blog/claude-code-plansdirectory)
44. [Claude Code Plan Mode: How It Works and When to Skip It](https://macmdviewer.com/blog/claude-code-plan-mode)
45. [Version control for Claude Code and Codex plans](https://flanner.io/blog/version-control-claude-code-codex-plans)
46. [Claude Code Plan Mode for .NET Developers - From First Plan to…](https://codewithmukesh.com/blog/plan-mode-claude-code/)
47. [Claude Code plan mode: your plan is already a .md file, and one setting puts it in your repo](https://wmedia.es/en/tips/claude-code-plan-mode-plan-file-repo)
48. [Where Claude Code Saves Plan Files & plansDirectory (2026)](https://www.memorylake.ai/en/blogs/claude-code-plan-file)
49. [\[Feature\]\[Grok Build CLI\] Configurable plans directory for plan-mode and /goal plan files (parity with Claude Code \`plansDirectory\`) · Issue #1588 · xai-org/plugin-marketplace · GitHub](https://github.com/xai-org/plugin-marketplace/issues/1588)
50. [Claude Code AGENTS.md Support: What Changed](https://claudcod.com/blog/claude-code-agents-md-support/)
51. [How do I run Claude Code \`/doctor prompt-audit\` on CLAUDE.md and skills? — claude/for](https://claude-for.com/guides/how-do-i-run-claude-code-doctor-prompt-audit)
52. [Claude Code Auto Mode: Turn It Off, Permission Modes Explained](https://qcode.cc/en/claude-code-auto-mode-guide)
53. [Claude Code Plan Mode: Shift+Tab, Exit and Default Setting (Oct 2026)](https://munderdiffl.in/blog/how-to-use-claude-code-plan-mode/)
54. <https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md>
55. [Claude Code changelog - Claude Code Docs](https://code.claude.com/docs/en/changelog)
56. [Claude Code Changelog Archive](https://claude-world.com/changelog/)
57. [Claude Code for Spec-Driven Development: Capabilities and Limits](https://www.augmentcode.com/guides/claude-code-spec-driven-development)
58. [Architecture Decision Records for AI Coding Agents: Where the Why Lives](https://www.braingrid.ai/blog/architecture-decision-records-for-ai-coding-agents)
59. [Adolfi.dev - AI generated Architecture Decision Records (ADR)](https://adolfi.dev/blog/ai-generated-adr/)
60. [Key Updates in Claude Code v2.1.282–v2.1.283 - Addition of /doctor prompt-audit and Auto Mode Becoming the Default](https://dev.classmethod.jp/en/articles/20260924-cc-updates-v2-1-283/)
61. [Claude Code /doctor prompt-audit: How to Use It, Real Results](https://arte.itlibra.com/en/articles/claude-code-doctor-prompt-audit)
62. [Claude Code Subagents Guide: .claude/agents Frontmatter & Failure Modes](https://yozm.blog/en/claude-code-subagent-productivity-guide)
63. [Architecture Decision Records Written by Your Coding Agent](https://nimbalyst.com/blog/architecture-decision-records-written-by-your-coding-agent/)
64. [Stop Bloating Your CLAUDE.md: Progressive Disclosure for AI Coding Tools](https://alexop.dev/posts/stop-bloating-your-claude-md-progressive-disclosure-ai-coding-tools/)
