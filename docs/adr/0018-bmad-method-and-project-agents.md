# 0018. BMad Method and project agents

Date: 2026-12-07. Status: accepted.

## Context

Features were planned and built straight from conversation, with the repeated workflows kept nowhere. The next goal is better UI/UX, which needs a design reference and someone looking at the screens with a different job from the one who writes them.

## Decision

- Install BMad Method 7.2.1 (Core Tools and Method) for Claude Code with its official installer, and commit the skills and `_bmad/` so every checkout has the same version. Project rules go in `_bmad/custom/rules.toml`, never in the installed files.
- Add three project subagents for what BMad does not cover: `ux-auditor`, `ui-reviewer`, `player-tester`.
- Write the existing design down in `docs/design.md`; audits live in `docs/ux/`.
- Drop the seven vendored Neon skills the project does not use.

## Consequences

- The repository gains a few MB of third-party skill files, which updates will rewrite; read the diff of an update before committing it, since skills are instructions an agent follows.
- BMad needs `uv` on the machine.
- Small changes do not need the ceremony: the table in `CONTRIBUTING.md` says which path fits which size.
