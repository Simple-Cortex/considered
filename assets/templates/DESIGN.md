# Design decisions

Captured during the design phase. Records the decisions that shape the surface,
the alternatives rejected, and the evidence behind each choice.

**Surface id:** `<kebab-case id>`
**Status:** draft | current | superseded
**Updated:** `<date or revision>`
**Supersedes:** `<previous revision or none>`

## Decisions

### D1: `<decision title>`

**Context:** `<what prompted this decision>`
**Decision:** `<what was decided>`
**Alternatives rejected:**
- `<alternative>` — `<why rejected>`

**Evidence:** `<links to research, user data, or reasoning>`
**Consequences:** `<what this enables and what it constrains>`

## Constraints carried forward

| Constraint | Source | Applies to |
| --- | --- | --- |
|  |  |  |

## Outcomes served

Only when a Job trace exists in `FRAME.md`. Otherwise omit this section.

| Outcome | Statement | Measure | Signal | Acceptance check | Confidence |
| --- | --- | --- | --- | --- | --- |
| `O#` |  |  |  |  |  |

**Signal** is the start and complete event or log name that shows the outcome is being served.
**Acceptance check** is written as a job story: "When <arrival state>, <performer> can <step> with <measure>." Label it `hypothesis` when the arrival state was built from a `record: hypothesis` record.
**Confidence** traces the record state: `evidenced`, `hypothesis`, or `mixed`.

Post-ship: if the measure does not move, reopen `jobs` and record the failed `O#` and whether the arrival state was assumed.

## Build hand-off

Optional. Write only when `.considered/JOBS.md` exists and the owner requests a hand-off. This is design-led, not a PRD.

**Problem:** `<the job story>`
**Solution:** `<the surface, from the contract>`

**Job stories** (at most about 10, each tied to an `O#`):

| ID | When | Performer | Can | So I can | Outcome | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| JS1 |  |  |  |  | `O#` | evidenced \| hypothesis |

**Vertical slices** (one job step end to end, break stage first, demoable alone):

| Slice | Scope | Blocked by |
| --- | --- | --- |
|  |  |  |

**Test seam:** the performer completes the step.
**Out of scope:** `<what this hand-off does not cover>`

No file paths, no tracker publishing.

## Open questions

- [ ] `<unresolved question>`
