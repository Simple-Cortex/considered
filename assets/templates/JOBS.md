# Jobs

Captured by `jobs`. Product-level: one file serves every surface. Keep it factual. Every claim about people cites an `E#` row. Protocol: `references/jobs.md`.

**Status:** draft | ready | blocked
**Record:** hypothesis | evidenced
**Form:** light | full
**Context:** market | mandated
**Updated:** `<date or revision>`
**Evidence checked:** `<transcripts, tickets, survey exports, analytics, or none>`
**jobs-score:** `<n>/12`

Revisit by: YYYY-MM-DD
Revisit when:
- new research is supplied
- a `Wrong if:` observation is seen

Re-running `jobs` diffs against this record, keeps every id stable, marks a replaced job `status: retired` with a dated reason (never deleted, never renumbered), and lists each `FRAME.md` decision that cites a changed job.

## Evidence ledger

Write this first. Statuses: `observed`, `reported`, `measured`, `estimate`, `synthetic`, `elicited (owner)`. An `elicited (owner)` row is an answer from the jobs interview: it counts as reported, is never observed, and can never reach the evidenced threshold alone. Locator: the question number (`owner interview Q3`). Participant ids only; no names, emails, case numbers, or exact locations.

| ID | Source | Locator | Performer | Verbatim or observation | Status |
| --- | --- | --- | --- | --- | --- |
| E1 | `<interview P1>` | `<00:00:00 or ticket id>` | `<role>` | > "" | observed |

**Divergent evidence:** `<E ids that disagree, and on what>`
**Missing from the evidence:** `<groups, roles, or contexts not represented>`

## Jobs gate

Each dimension is 0, 1, or 2. Total out of 12. Below 6, write `record: hypothesis` and assign `RQ#` rows. Each Score cell is a literal 0, 1 or 2. Add ` (user-accepted)` after the jobs-score only when the user chose to proceed past a named gap. A dimension supported only by `reported` rows scores at most 1; only by `estimate` or `synthetic`, 0.

| # | Dimension | 0 | 1 | 2 | Score | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| JG1 | Performer named | "users" | a role | role, context of use, chose or assigned |  |  |
| JG2 | Main job stated | none, or names a solution | verb and object, wrong altitude | verb, object, clarifier; solution-free; passes the altitude test |  |  |
| JG3 | Evidence observed | none, or synthetic only | reported or one source | observed or measured from at least three distinct performers or sources |  |  |
| JG4 | Map covered | none | some stages | every stage has a step; break stage named with evidence |  |  |
| JG5 | Outcomes measurable | none | adjectives | direction, metric, object; each cites E# |  |  |
| JG6 | Alternatives known | none | one named | workaround, doing nothing, competing set, with forces |  |  |

**Total:** `<n>` / 12 (written by `jobs lint --fix-total`)
**Gate:** proceed | proceed with recorded risk | evidence requested, not mapping yet | interview plan written | hypothesis record written

## Validation questions (hypothesis records)

Required when `record: hypothesis`. Each gap carries an `RQ#` with a gap type: `desk`, `interview`, `probe`, or `task`.

| ID | Gap | Gap type | Recommended answer | What it unblocks |
| --- | --- | --- | --- | --- |
| RQ1 |  | desk \| interview \| probe \| task |  |  |

## Performers

| ID | Performer | Context of use | Chose or assigned | Evidence |
| --- | --- | --- | --- | --- |
| J1 |  |  |  |  |

One map per performer. A second performer gets its own Main job, Job map, and Outcomes sections, suffixed with its id.

## Main job (J1)

**Statement:** `<verb> <object> <clarifier>`
**Job story:** When `<situation>`, I want to `<motivation>`, so I can `<outcome>`.
**Functional:** `<the progress sought>`
**Social:** `<how they want to be regarded>`
**Emotional:** `<how they want to feel, or avoid feeling>`
**Status:** active | retired (`<date and reason>`)
**Wrong if:** `<the observation that would show this is not the job being hired>`
**Confidence:** assumed | evidenced
**Context sentence:** When `<situation>`, `<performer>` needs to `<job>`, so they can `<progress>`.
**Altitude check:** too high because | too low because | right because
**Evidence:**

## Dimensions

| Dimension | Statement | Evidence | Status |
| --- | --- | --- | --- |
| Functional |  |  | observed \| reported \| estimate |
| Emotional |  |  | observed \| reported \| estimate |
| Social |  |  | observed \| reported \| estimate |

Emotional and social rows shape `experience` and `persuade` structure. They are never the source of a rendered claim.

## Anti-needs

Hard limits the performer will not tolerate.

| ID | Anti-need | Evidence |
| --- | --- | --- |
| X1 |  |  |

## Job map (J1)

| Stage | Steps (performer actions, not screens) | Current workaround | Breaks today | Evidence |
| --- | --- | --- | --- | --- |
| Define |  |  | no |  |
| Locate |  |  | no |  |
| Prepare |  |  | no |  |
| Confirm |  |  | no |  |
| Execute |  |  | no |  |
| Monitor |  |  | no |  |
| Modify |  |  | no |  |
| Conclude |  |  | no |  |

**Break stage:** `<stage>` because `<E ids>`

## Outcomes (J1)

Direction (`minimize` or `increase`) + metric + object + optional clarifier. No adjectives.

| ID | Stage | Outcome | Evidence | Status | Measure | Rank |
| --- | --- | --- | --- | --- | --- | --- |
| O1 |  |  |  |  | `<task time, error count, event, or none>` |  |

**Rank method:** `jobs score` on `<path>`, n = `<n>` | `rank: estimate` (evidence strength and break-stage severity)

## Forces

| ID | Force | Statement | Evidence |
| --- | --- | --- | --- |
| F1 | push |  |  |
| F2 | pull |  |  |
| F3 | anxiety |  |  |
| F4 | habit |  |  |

## Alternatives

| ID | Alternative | Hire moment or use moment | Why it wins today | Why it fails | Evidence |
| --- | --- | --- | --- | --- | --- |
| C1 | doing nothing |  |  |  |  |

## Scope ledger

Every surface candidate and feature cites an `O#` or is listed `not job-driven` with a reason.

| Candidate or feature | Serves | Or |
| --- | --- | --- |
|  |  |  |

## Surface candidates

Proposals for `frame`, not designs.

| Surface id | Performer | Stage | Top outcomes | Likely mode | Hire or use | Why before the others | Next |
| --- | --- | --- | --- | --- | --- | --- | --- |
|  | J1 |  |  |  |  |  | next |

## Assumptions

Carry every 0-scored gate dimension here when the user accepted the risk. `frame` inherits these rows.

| ID | Assumption | Impact | Validation path |
| --- | --- | --- | --- |
| A1 |  |  |  |

## Blocking facts

Only facts that would change which evidence may be collected (consent, privacy, information-collection clearance) or which performer the product serves. Write `None` when there are none.

| ID | Missing fact | Why it blocks | Exact question | Affected command |
| --- | --- | --- | --- | --- |
| B1 |  |  |  |  |
