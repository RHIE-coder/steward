<p align="center">
  <img src="./assets/steward-logo.png" alt="Steward" width="560">
</p>

<h1 align="center">Steward</h1>

<p align="center">
  <strong>An implementation-first workflow harness for Claude Code and Codex.</strong>
</p>

<p align="center">
  Steward helps agents ship better code: align the request, read the code, change the right place, and prove the result with real checks.
</p>

<p align="center">
  Claude Code + Codex plugin · Windows / macOS / Linux · v0.3.0 · MIT
</p>

<p align="center">
  <a href="./README.ko.md">한국어</a> | <strong>English</strong>
</p>

## Why Steward

Many harness plugins spend their best tokens up front: brainstorming, expanding specs, writing plans, and producing documents that can go stale before the code lands.

Steward takes a different bet: most of the value is in implementing the requested change correctly.

Implementation-first does not mean "just code." Steward works by:

1. aligning the user's intent with the agent's understanding
2. reading the existing codebase before choosing an approach
3. finding the code path that already owns the behavior
4. making the smallest correct change in that ownership path
5. verifying continuously with the repository's real commands and UI bindings
6. reviewing the result before the final gate
7. syncing product and QA docs only for behavior that actually changed

It still respects specs, but it treats documentation as a living contract to keep in sync with real behavior, not as a ritual that must consume the whole task.

Use Steward when you want agents to:

- sized correctly: tiny edits stay tiny, larger work gets structure
- implementation-first: align intent, read the code, change the owning path, verify as it goes
- quality-heavy: build work is checked through tests, type checks, builds, review, UI checks, and project-specific gates
- spec-aware when it matters: meaningful behavior changes sync product and QA docs after the implementation path is clear
- project-bound: every repository supplies its own commands, paths, and preview/test bindings
- honest at closeout: failures, skipped checks, and remaining risks are reported plainly

## What Makes It Different

Steward's core idea is simple: do not let planning become the work, and do not let implementation be a blind patch.

Many agent extensions focus on ideation, role delegation, command libraries, memory, or orchestration. Steward focuses on the delivery contract around a change:

1. What kind of request is this?
2. How does intake align the desired outcome with the agent's understanding?
3. Which existing code path owns the behavior?
4. What is the smallest correct implementation inside that ownership path?
5. Which project commands, UI checks, reviews, and gates prove the change is valid?
6. Which product or QA docs must be synced so they do not drift from the code?
7. What exactly passed, failed, or remains open?

That makes Steward especially useful for repositories where the problem is not "the agent needs more ideas." The problem is getting the requested change implemented cleanly, verified against the real project, and kept aligned with the docs that still matter.

## Install

### Claude Code

Add the marketplace in Claude Code:

```text
/plugin marketplace add RHIE-coder/steward
```

Install the plugin:

```text
/plugin install steward@steward
```

Reload plugins if Claude Code asks you to:

```text
/reload-plugins
```

### Codex

Add the marketplace:

```bash
codex plugin marketplace add RHIE-coder/steward
```

Open Codex and browse plugins:

```text
/plugins
```

Install **Steward** from the marketplace and start a new thread.

## Global Install Safety

Installing Steward globally adds its skills and session rules to your agent, but it does not automatically take ownership of every project.

- Multiple harnesses may coexist under `.harness/{plugin_name}/`.
- Only one harness is active. The active harness is selected by `HARNESS_MAIN` or the gitignored `.harness-main` file.
- Steward runs only when the active harness is `steward`.
- If `.harness-main` is missing, hooks stay quiet. Explicit Steward setup creates it with `steward`.
- Steward-owned config and runtime files live under `.harness/steward/`.

## Initialize a Project

Open the project where Steward should run, then ask your agent:

```text
Set up Steward in this project.
```

Steward creates `.harness/steward/config.yaml`. If `.harness-main` does not exist, setup also creates it with `steward` so Steward is the active harness. Fill in the project-specific commands and paths:

```yaml
core: steward
managed_by: steward
schema_version: 1

values:
  tdd_mode: routed
  typecheck_command: "npm run typecheck"
  build_command: "npm run build"
  test_command: "npm test"
  spec_dir: "docs/spec"
  qa_dir: "docs/qa"
  glossary_path: "docs/spec/glossary.md"

bindings:
  ui-preview: "./.harness/steward/project/impl/ui-preview.md"
  e2e-runner: "npx playwright test"
```

Use `values` for plain project settings such as commands and document paths. Use `bindings` for project-specific capabilities such as opening a preview server, running end-to-end tests, taking screenshots, or checking visual quality.

## Workflow Routes

Steward starts every request by choosing the smallest route that can handle the work.

| Route | Use it for | What happens |
|---|---|---|
| `direct` | Tiny, obvious edits | Change, verify, report |
| `hotfix` | Very small urgent fixes | Build, gate |
| `small` | Clear scoped work | Align intent, build, review, gate, report |
| `feature` | New behavior or meaningful product changes | Align intent, sync specs, build, review, gate, report |
| `greenfield` | New surfaces, services, or apps | Full workflow with deeper design and spec sync |
| `consult` | Questions, analysis, code review, research | Read-only answer, no file edits |

Each route keeps the same principle: apply the right amount of process for the size and risk of the change.

## How Steward Protects Implementation Quality

Steward puts most of its effort where agent implementation usually fails:

- it uses intake to align done criteria, not to run a planning ceremony
- it reads the existing codebase before choosing an approach
- it changes the owning layer instead of scattering rules across screens or call sites
- it follows the repository's own commands instead of generic guesses
- it runs type checks, tests, builds, and optional end-to-end gates from `.harness/steward/config.yaml` when `.harness-main` or `HARNESS_MAIN` selects `steward`
- it can open real UI previews, capture screenshots, check contrast, and verify interactions when those bindings exist
- it reviews changes before the final gate, with deeper review for larger work
- it records what was verified and what was skipped
- it syncs living specs and QA docs when behavior changes, so docs follow reality instead of becoming stale plans

## Stages

### Intake

Turns the request into implementable done criteria. Steward aligns the desired outcome with what the agent understood, then resolves only the details that can change the implementation. By the end of intake, it should be clear what must be built for the task to be done.

### Spec

Keeps living product and QA docs aligned with behavior that actually changes. The goal is not to generate more planning artifacts; it is to prevent the code and the docs from drifting apart.

### Build

Finds the owning code path, makes the smallest correct change, and verifies it with the commands configured in `.harness/steward/config.yaml`. UI work can use project bindings such as `ui-preview`, screenshot capture, or contrast checks.

### Review

Checks whether the implementation is coherent before it reaches the final gate. Small work gets a focused quality pass. Larger work can split review across quality, security, performance, architecture, and UI.

### Gate

Runs the full verification set: type check, build, tests, optional end-to-end tests, and spec drift checks. If the configured gate fails, Steward reports the failing part instead of pretending the work is complete.

### Report

Closes the loop with a concise summary: what the user asked for, what changed, what passed, what failed or was skipped, and what remains.

### Immunize

When a mistake or correction reveals a repeatable failure mode, Steward can turn that lesson into a durable guardrail.

## What Ships In This Plugin

Steward is packaged as a plugin with:

- workflow skills for each stage
- hooks for session rules and command-time checks
- focused agent definitions for review and planning work
- an interface contract for required commands, paths, and optional capabilities
- setup helpers that create `.harness/steward/config.yaml`, `.harness/steward/` files, and `.harness-main` when no active harness has been selected

The plugin stays reusable because project-specific details live in the consuming repository, not inside Steward itself.

## Repository Layout

```text
steward/
├── .agents/plugins/marketplace.json
├── .claude-plugin/marketplace.json
├── assets/steward-logo.png
└── plugins/steward/
    ├── .codex-plugin/plugin.json
    ├── .claude-plugin/plugin.json
    ├── skills/
    ├── hooks/
    ├── agents/
    ├── contracts/
    └── interface.json
```

## License

MIT © 2026 MinHyung RHIE
