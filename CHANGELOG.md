# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Entries describe user-visible changes. See `docs/changelog-policy.md` for what
belongs here and what stays in the development log.

## [0.10.1] - 2026-12-07

### Fixed

- The CI check escapes text it reports in GitHub annotations and the step summary, so a file name in a pull request cannot start its own workflow command or break the summary table.
- The once-a-day companion notice stays quiet on any JSON request, including a command's own `--json` flag.

## [0.10.0] - 2026-12-07

### Added

- `considered doctor` checks a repo's setup (Node, the skill, the Rust companion, the browser, product context, job record, CI) and prints the exact command to fix each gap. `--format json` gives a machine-readable report.
- Prebuilt Rust companion binaries for macOS, Linux and Windows are attached to each release. When the companion is missing, the CLI says so once a day and shows the install command; `CONSIDERED_QUIET_NATIVE=1` silences it.
- A GitHub Action and a workflow template (`assets/templates/considered-ci.yml`) check design records on every pull request: a surface with a frame has a job record, every job and outcome the frame traces to exists, and the review gate passes. It fails the check by default; `mode: warn` reports without failing.
- The jobs stage can interview the product owner when there are no notes, tickets or surveys, and writes a hypothesis job record from the answers. Records carry a revisit date or trigger.

### Changed

- The jobs stage is required: `frame` runs it first when no job record exists. `init` now runs `doctor`, starts the job record and offers the CI check.
- A hypothesis job record never adds a fact to the page. Every behaviour stated in copy, examples, captions or sample data traces to the brief or product context.
- Putting another person's name on a place, task or record waits for that person to accept, and a qualification gate checks a record the person cannot set for themselves.
- Critique now flags a fixed or sticky bar that covers the main answer, and a count of differences that does not name the first one.
- The companion is found only from absolute `PATH` folders outside the working directory.

### Known limitations

- On a review-and-approve surface, Approve can still be the loudest control while a difference or possible duplicate is open. Check that risky approvals ask for confirmation.

## [0.9.1] - 2026-12-07

### Changed

- Stated facts a visitor checks when deciding (price, platform, size limit) now appear whole in the first viewport, not only behind an input or later on the page.
- A guess in a hypothesis job record can reorder stated facts but never hide one.
- The first-viewport price rule now covers any persuade page whose brief states a price, and a price lookup opens with a typical value filled in.

### Known limitations

- On a page with no research, an example or demo can still describe how a feature behaves beyond the supplied facts. Check example captions against the brief.

## [0.9.0] - 2026-12-07

### Added

- `jobs` stage: an optional step before `frame` that turns interview notes, tickets, surveys, or observations into a product-level job record, `.considered/JOBS.md`. It runs when research or a requested job is available; a run that skips it is unchanged.
- `JOBS.md` is an evidence ledger. Every claim is either an evidenced record (traceable to quoted source material) or a hypothesis record (stated as a guess, with the research that would settle it). Hypothesis is the default when evidence is thin.
- Per-performer job maps: each person who performs the job gets their own map instead of a blended one, with outcomes, anti-needs (what the design must not do to them), and a `Wrong if:` line naming the observation that would show the record is mistaken.
- Interview plan template for gathering the evidence a hypothesis record still lacks.
- `considered jobs lint [--sources] [--gate] [--fix-total]`: checks a `JOBS.md` for invented quotes, unfilled evidence rows, and gate scores that do not add up; `--sources` verifies quotes against the supplied material, `--gate` enforces the jobs gate, and `--fix-total` rewrites the gate total as the sum of its parts.

### Changed

- `frame` and `structure` read `JOBS.md` when it exists. Two performers each get a place on the main view; a P0 question carries exactly one outcome; where performers disagree, the disagreement becomes stated behaviour, including who may change whose record.
- Prominence anti-needs cap the tier a surface element can take, and at equal evidence an everyday outcome outranks a rare one.
- The `jobs` rules ship as provisional (S3 leads), except `JOB-04` and `JOB-05`, the honesty rules, which are S1.

### Known limitations

- With no research (a hypothesis record), a persuade page can under-show the price or start an interactive price check empty. Check that the first viewport carries the price.

### Fixed

- `references/critique.md` and rule `EVAL-03` now state the ship gate the policy file executes: a weighted score of at least 120 and a floor of 3 on five dimensions (D1, D2, D3, D7, D8). They still said 112 and four floors, left over from before the 2026-08-03 calibration in `assets/rules/gate.json`. The Revise band moves to 84 to 119 to match.

## [0.8.1] - 2026-10-20

### Changed

- Portfolio guidance: a reproduced work keeps its native aspect inside its frame and carries its title and client or role in the same viewport; the identity line above the work is limited to a name, a role, and one sentence.
- Pricing guidance: a plan priced by usage, seat, or quote still shows its price state beside its name ("Free", "Custom pricing", a per-seat rate with its billing basis), and a billing toggle or audience switch takes one row above the plans.

## [0.8.0] - 2026-10-19

### Added

- Principles documentation: `STRUCTURE.md` gains a "Principles Applied" section where the builder records the principles that drove each decision.
- Principles compliance pass in `critique`: the reviewer independently checks the built surface against the principles that apply to it and reports violations at each principle's own severity.

### Changed

- `design-system query` coverage drops the always-equal `available` and always-empty `skipped_corrupt` fields.

### Fixed

- `design-system query` skips results larger than `--max-bytes` and reports them as `oversized` (bounded to 10 names plus `oversized_count`) instead of returning nothing.
- Snapshot digests no longer depend on how the index path is spelled.
- Source-fingerprint paths with a leading `./` now resolve; other unsafe paths are kept and reported `unknown` by `freshness`.
- `complete` imports remove cached details of dropped components.
- The principles index is rebuilt from per-rule text with correct mode tags; cross-cutting rules apply to every mode.
- The principles index regeneration script no longer ships in the installed skill.

## [0.7.2] - 2026-10-19

### Added

- Design-system evidence cache: reusable component and design-token facts
  that compose and critique can consult instead of re-deriving library fit
  on every build. The cache lives under `.considered/cache/design-systems/`
  and is populated by the agent through the `design-system` command, as described in
  `references/design-system-evidence.md`.
- Principles layer: 94 principles extracted from mode references and
  cross-cutting guidance, tagged with 12 decision types (pricing, hierarchy,
  action-placement, proof, objection-handling, narrative, density, state,
  form, navigation, emphasis, disclosure). The agent reads
  `assets/principles-index.json` during compose and filters by context
  (mode, decision type, tier, surface) at each major decision point.
  Principles now actively guide composition instead of just auditing after
  the fact.

### Changed

- `compose` protocol now reads the principles index (step 2) and consults
  relevant principles at each major decision point (step 4). The workflow
  instructs the agent to filter by mode, decision type, tier, and surface,
  then apply the matching guidance during build.

## [0.7.1] - 2026-09-14

### Added

- `lint` now emits `HON-03` review leads when source text carries instance
  data that is not marked illustrative nearby: email addresses, card
  fragments, invoice or period labels, recency phrases ("last used 3 days
  ago"), name-and-email pairs, and current-value settings such as a timezone
  or date format. Leads, never proof, like the other `COMP` heuristics; the
  critique pass now starts its honesty check from them.
- `PERS-12` "Whole before large": a reproduced work is shown whole and legible
  in the first viewport before any zoomed or cropped view, and a paired text
  column matches its height.
- `PERS-13` "The offer set is visible before the argument": on a pricing or
  plan-selection surface every plan's name and price sits in the first
  viewport, whatever framing precedes it.
- `COMP-19` "Native controls wear the theme": select, input, textarea,
  checkbox, radio and button elements carry the surface's ground, ink, border
  and focus tokens; a user-agent default box on a themed ground is a render
  defect.

### Changed

- `EXP-07` now applies to every surface, not only calming or focus surfaces:
  primary actions and ambient chrome avoid alarm-coded hues unless the action
  is destructive or the surface's job is to warn.
- The canonical CLI in the skill text is `node <skill-dir>/bin/considered.mjs
  <utility>` for `roll`, `contract`, `lint`, and `gate`. The dispatcher runs
  the native engine when `considered-rs` is present and the Node scripts
  otherwise, with identical output; calling `scripts/*.mjs` directly still
  works.
- Skill text is host-neutral: `<skill-dir>` is defined; the contract sidecar
  path is stated as `.considered/<surface-id>/CONTRACT.md`; the no-Node roll
  fallback names the deck files and tier order; headless runs record a
  question and its assumption instead of inventing an answer; a supplied
  surface or route id is preferred over a derived slug; the install table
  covers any host that loads `<skills-dir>/<name>/SKILL.md`; the contract
  template names the safe comment wrapper per file type.
- `references/persuade.md` and `references/workflow.md` gain worked examples
  for `PERS-12` and `HON-06` (the skill's own tier and zone vocabulary is not
  user copy).

### Fixed

- Under the native engine, `validate`, `contract`, `gate`, `roll`,
  `context --experimental`, and `validate-skill` failed with "Cannot find
  project root" whenever the installed skill was invoked from outside its own
  directory. The dispatcher now passes the skill root explicitly (`--root`,
  also accepted directly by each `considered-rs` subcommand); `status` and
  `verify` stay anchored to the caller's project by design. The compact
  contract cache lives under the caller's `.considered/cache`, never inside
  the skill install. A usage error (exit 2) now carries the same
  `usage_error` envelope field on both engines; see the envelope error-code
  table in `docs/engine-capabilities.md`.
- The contract parser (Node and Rust) no longer splits a HIERARCHY row on a
  comma or semicolon inside its reason text, ignores Markdown fence lines,
  and stops the ROLL field correctly when the contract body is indented
  inside a comment. A multi-element row with per-item reasons was never a
  documented shape and now parses as one element plus its reason.
- Every `scripts/*.mjs` command answers `--help`/`-h`; `lint` explains that it
  takes one directory or file; `gate` shows a complete example invocation.


## [0.7.0] - 2026-09-13

### Added

- Native Rust engine (`considered-rs`) for `contract`, `gate`, `inventory`,
  `lint`, `validate`, and `roll`. When the binary is present the CLI selects
  it for supported argument shapes and otherwise runs the Node implementation;
  output is byte-identical between engines. Install with
  `cargo install --path crates/considered-cli`.
- `--format engine-json`: a versioned envelope stating which engine ran and
  why, alongside the unchanged `--json` output.
- Native-only lifecycle commands `validate skill`, `status`, `verify`, and
  `context --experimental`. Without the binary they report
  `manual-unavailable` rather than failing silently.
- Engine capability matrix (`assets/templates/engine-capabilities.json`),
  with `docs/engine-capabilities.md` and `docs/known-limitations.md`
  recording what is tested and what is not.

### Changed

- Install moves to the Agent Skills CLI:
  `npx skills@latest add Simple-Cortex/considered`. The CLI resolves the host's
  skills directory itself; `--agent`, `--global`, and `--full-depth` are
  supported. The manual path — clone and run `node scripts/install.mjs --dest
  <dir>` — is unchanged.
- README examples invoke `node <skill-dir>/scripts/<util>.mjs`. The bare
  `considered <util>` form required a global npm install and is no longer
  documented.
- `runtime-manifest.json` is the single authority for which files an install
  contains.

### Deprecated

- The `considered` npm package. It still installs but receives no further
  releases.

### Fixed

- Development files are no longer included in installs.

## [0.6.0] - 2026-08-04

### Added

- Interactive install wizard for the npm package: run in a terminal, it
  detected a project or global skills directory, confirmed the destination
  before writing, and never silently overwrote an existing install.
  Superseded by the Agent Skills CLI.
- `install --yes` for non-interactive use, proceeding only when a confident
  default exists.

## [0.5.0] - 2026-08-04

### Added

- `PERS-11` ("the argument survives collapse"), bringing the guidance corpus
  to 190 rules.

### Fixed

- Harness reliability fixes, each covered by a regression check.

## [0.4.0] - 2026-08-03

### Added

- A clamp on invented specificity: the skill no longer fabricates concrete
  detail the brief did not supply, with matching builder-side teaching in
  `references/craft.md`.
- Six guidance rules covering operate-mode density, persuade-mode evidence,
  and mode-independent direction expression.
- New frozen scenario: a 390 px mobile guided session surface.

### Fixed

- `capture.mjs`: directory routes served without a trailing slash rendered
  incorrectly.
- `blind.mjs` sanitizer: an over-broad rule stripped content it should have
  preserved.

## [0.3.0] - 2026-07-31

### Added

- The evaluation runner (`evals/runner/`) and the first published evaluation
  record (`evals/results/m0-001/`).

### Fixed

- `eval.mjs` failed when the output directory's parent did not exist.
- `assemble.mjs` joined findings on a field the review forms do not use.

## [0.2.0] - 2026-07-31

### Added

- `SKILL.md` entry point with mode, surface, and command routing.
- `skills/<command>/SKILL.md` for all eight commands (`init`, `frame`,
  `structure`, `compose`, `critique`, `subtract`, `harden`, `document`).
- `references/workflow.md` as the normative command, artifact, and all-host
  fallback specification.
- The brief gate: `frame` scores every brief on an eight-dimension rubric and
  blocks design work on an unscored or failing brief.
- Fifteen reference catalogs covering modes, information architecture,
  hierarchy, actions, forms, states, accessibility, craft, and critique.
- The consequence-to-friction ladder: friction scales to the cost of being
  wrong, not to how destructive an action sounds.
- A required steelman section in the reviewer packet.
- A dashboard-type declaration (`operational | analytical | strategic |
  embedded`).
- Deterministic roll (`scripts/roll.mjs`) assigning three structure laws and
  one visual direction, so the agent cannot pick its comfort zone.
- Contract, source, and render validators plus the `gate` decision script.
- 167 rules across four manifests, with bidirectional coverage validation —
  every rule must be both taught and enforced.
- The ship-gate policy as data (`assets/rules/gate.json`).
- Matched evaluation harness with ten scenarios and a result schema.
- Continuous integration across Node 20 and 22.

### Changed

- Gate thresholds moved from code into `assets/rules/gate.json`.
- `SKILL.md`'s frontmatter description rewritten as trigger conditions only.
- `engines.node` raised from `>=18` to `>=20`.

### Fixed

- `scripts/install.mjs` copied the entire repository root into the
  destination.
- The ship gate failed open on an incomplete review.
- Nineteen rules were enforceable but taught in no reference.
- Accessibility gates `A11Y-01`–`A11Y-12` had inconsistent severity across
  manifests.
- `scripts/test.mjs` under-reported per-test passes.
