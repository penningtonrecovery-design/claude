# Working with two agents: Claude Code and Grok Build

Two AI coding agents work in this repository:

- **Claude Code**, in Claude Code sessions.
- **Grok Build**, the `@Build` bot in Slack (formerly Cursor in Slack).

## How work is split

- The owner gives each agent its own tasks. Agents do not assign work to each other.
- Each agent works on its own branch, never directly on the main branch
  (`claude/claude-md-confidence-rule-9kea8a`, GitHub's default). If a task starts with the main branch checked out, create a new branch before the first commit.
- Before starting, check open pull requests so you don't change the same files as the other agent's unmerged work. If you would, tell the owner first. `decisions/log.md` is the exception: both agents append to it, so overlap there is expected.

## Getting work into the main branch

1. The agent that did the work opens a pull request into the main branch. The description says what changed, why, and how it was tested.
2. The **other** agent reviews it. A review is comments only: the reviewer writes on the pull request (problems found, or that it looks good) and never commits or pushes to the author's branch. The author makes any changes.
3. **The owner merges.** Agents never merge their own or each other's pull requests.

## How reviews are requested

The owner asks for each review; nothing runs on a schedule.

- To have Claude review Build's work: the owner gives Claude Code the pull request link, or says "review Build's PR".
- To have Build review Claude's work: the owner asks `@Build` in Slack, or asks Claude to post the request in the owner's DM with Build. That message appears as coming from the owner.

## Shared rules

Both agents follow `CLAUDE.md` and `AGENTS.md`, including logging meaningful decisions in `decisions/log.md`. When two open pull requests both append to the log, the author of the one that conflicts after the other is merged updates their branch so it keeps both entries; the owner then merges it.
