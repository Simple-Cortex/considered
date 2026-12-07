# Jobs

Purpose: normative protocol for the `jobs` command, a required stage of the chain. It turns evidence about people, or an owner interview when there is no research, into a product-level job record that `frame` draws from, so ranked questions trace to a stated need instead of a guessed one.

Contents: when to run, the two record states, the evidence ledger, the jobs gate, the jobs interview, statement grammar, the job map, outcomes, job dimensions, anti-needs, forces and alternatives, priority, scope ledger, surface candidates, handoff to `frame`, revisits, red flags, rule catalog.

How to use this file: `jobs` reads it top to bottom. `frame` reads §11–§11b. The reviewer reads §13 only when a finding concerns rendered claims about people. Do not load it while composing.

---

## 1. When `jobs` runs

`jobs` is required and sits upstream of `frame`: `init → jobs → frame → structure → compose → critique → document`. `LOOP-02`'s minimum chain includes it: a run with no `.considered/JOBS.md` is not complete.

`frame` with no `.considered/JOBS.md` routes to `jobs` first. The one exception is a review-only request on an existing surface. There `critique` runs, and it reports the missing record as `JOB-13` (S3, "surface reviewed without a job record"). It does not block.

There are three ways in, and all of them write the same record:

1. **Research supplied** (interview notes, transcripts, support tickets, survey exports, call summaries, observation notes): score the ledger (§4). The result is `record: evidenced` or `record: hypothesis`.
2. **Mandated product** (government, enterprise-assigned, compliance-required): use the variant in `references/jobs-mandated.md`.
3. **No research:** run the jobs interview (§4c). The result is `record: hypothesis`.

The record must exist even when the request is narrow. A run that moves no decision, task, structure, or priority does not use this skill at all, so there is no "skip jobs" path inside it.

`jobs` is product-level. One `.considered/JOBS.md` serves every surface. A second job performer gets a second map inside the same file, never a merged one.

### Right-sizing

Pick the form before writing (a record built from an owner interview is usually light):

- **Light** (`form: light`): one performer, the job story, outcomes, and anti-needs. About one page.
- **Full** (`form: full`): adds the map, forces, survey score, and scope ledger.

Run light when one performer, the job and the reason are already stated, and the change is reversible. Run full when there are several performers, any of who/what/why is missing or contested, or the change is hard to reverse.

## 2. The two record states

Every `JOBS.md` declares its state in the header:

| State | When | What it means for `frame` |
| --- | --- | --- |
| `record: evidenced` | jobs-score ≥ 6 of 12, with `observed` or `measured` rows from at least three distinct performers or sources. A score ≥ 6 with fewer than three observed sources is `evidenced` only with `user-accepted` and the gap named; otherwise `hypothesis`. | `frame` scores PS1, PS4, PS5, PS8 from the record without a cap |
| `record: hypothesis` | jobs-score < 6, or evidence is `estimate` or `reported` only, or score ≥ 6 with fewer than three observed sources and no user-accepted record | every job carries `confidence: assumed` and a validation question `RQ#` with a gap type; PS1, PS4, PS5, PS8 citing the record cap at 1; nothing from it renders as a claim about people (`HON-01`, `JOB-08`) |

A record built from an owner interview is always `hypothesis`: its source rows are `elicited (owner)` (§3), which count as reported, never as observed.

Below 6 of 12, the default is `record: hypothesis`. `user-accepted` remains only for evidenced records the user chooses to proceed with despite a named gap.

A hypothesis record may drive `frame`. Arrival and exit states inherit the record's confidence. From a hypothesis record, the arrival state holds only situational facts (what the person brings, where, when); any feeling stays an `A#` and never drives a `harden` requirement as given. Acceptance checks built on a hypothesis arrival state are labelled `hypothesis`. An `A#` from a hypothesis record never lowers the prominence or position of a supplied fact; it may order facts, never hide one. A post-ship miss then records whether the arrival state was assumed.

## 3. The evidence ledger

Every claim about people in `JOBS.md` cites an `E#` row. Write the ledger first; the map is built from it, never the reverse.

| Status | Meaning | Counts toward the jobs gate | Counts toward opportunity scores |
| --- | --- | --- | --- |
| `observed` | Verbatim words or a directly recorded behavior from a named source (transcript line, session recording, analytics event with a named query, ticket text) | yes | no (qualitative) |
| `reported` | Secondhand account: a stakeholder, a sales note, a support summary, a policy owner describing users | half weight: caps a dimension at 1 | no |
| `elicited (owner)` | The owner's answer to a jobs interview question (§4c). It counts as `reported`, never as `observed`. | half weight: caps a dimension at 1, can never reach the evidenced threshold alone | no |
| `measured` | Survey or instrumented data with a stated n and collection method | yes | yes |
| `estimate` | Team judgment with no source. Allowed, labeled, and listed as `A#` | no | no |
| `synthetic` | Generated by a model, a simulated interview, or an invented persona | no, never | no, never |

An analytics event or log row with a named query or source is `observed` behavior. An aggregate is `measured` only with n and method. The agent's reading of the data is `estimate`.

Rules for the ledger (`JOB-03`, `JOB-04`, `JOB-05`):

- Quotes are verbatim and carry a source id and locator (`P3, 00:14:22` or `ticket 4471`). A paraphrase is labeled `paraphrase` and drops to `reported`.
- Replace names, emails, case numbers, and exact locations with participant ids before writing. The ledger records who said it by role, not by identity.
- Keep divergent evidence. When two performers disagree, record both rows and name the split; do not average people. `frame` turns each named split into one surface behaviour (who sees it, who may do it) in a 'Where the evidence disagrees' table, or carries it as an `A#`. With two or more performers, the object model says whose record each changing action may touch (own, any, or coordinator override). An action that puts another person's name on a place, task, or record touches that person's record: it waits for their accept step (or a coordinator's), and "no approval step" removes only the approver, never the recipient. A qualification that gates a role is checked against a record the actor cannot set for themselves (a labelled sample roster will do); a box the actor ticks is not a check, so show the gate as unverified instead.
- A quote that cannot be found in the supplied source is deleted, not softened. A fabricated quote is an S1 finding. When the sources are files on disk, run `node <skill-dir>/bin/considered.mjs jobs lint .considered/JOBS.md --sources <dir>`; it reports every quoted row it cannot find verbatim. Without files, label the check `check: blocked`.
- An `estimate` row states the agent's reading in plain prose. It never puts words in a performer's mouth: no quoted voices, no invented first-person lines ("Diner: 'I want…'"); a quoted UI label or term is fine. An invented voice is a fabricated quote whatever its label (`JOB-04`).
- An owner answer is an `elicited (owner)` row. The locator is the question number (`owner interview Q3`). Quote the owner's words or label the row `paraphrase`. It never carries the status `observed` or `measured`, and a record whose only rows are elicited stays `record: hypothesis`.
- Delete template rows you did not fill. A row with an empty quote is not evidence.
- Synthetic material may seed an interview plan. It never becomes an `E#` row with any status but `synthetic`, and nothing cites it as support.

## 4. The jobs gate

Score the job record before mapping outcomes or proposing surfaces. Each dimension is 0, 1, or 2; the total is out of 12. The rubric lives in `assets/templates/JOBS.md`. Score the six dimensions; do not add them yourself. Run `node <skill-dir>/bin/considered.mjs jobs lint .considered/JOBS.md --fix-total` (add `--sources <dir>` when sources are files): it writes the sum into the Total and `jobs-score` lines, then lints. Resolve every lead, and recheck the record state against the written total. Without the helper, label the check `check: blocked` and add the six scores by hand.

| # | Dimension | What a 2 requires |
| --- | --- | --- |
| JG1 | Performer named | a role, the context of use, and whether they chose the tool or were assigned it |
| JG2 | Main job stated | a solution-free statement in the grammar of §5, at the altitude test of §5 |
| JG3 | Evidence observed | `observed` or `measured` rows from at least three distinct performers or sources |
| JG4 | Map covered | every stage of §6 has at least one step, and the stage where the job breaks today is named with evidence |
| JG5 | Outcomes measurable | each top outcome has direction, metric, and object, and cites an `E#` |
| JG6 | Alternatives known | the current workaround, non-consumption (doing nothing), and the competing set, each with forces |

A `reported`-only dimension scores at most 1. A dimension supported only by `estimate` or `synthetic` rows scores 0.

### Jobs gate loop

A record below 6 of 12 is not yet an evidenced job record. The deliverable is evidence, a hypothesis record, or an interview plan. The stage is never skipped: `frame` needs a record.

1. Present the total, the dimensions at 0 or 1, and what each gap would change downstream (which `frame` dimensions it would leave unscored).
2. Offer four routes: (a) the user supplies or points to existing evidence, asked as one numbered batch of at most three requests ordered by the gap they close; (b) run the jobs interview (§4c) when there is no research and an owner can answer, which writes `record: hypothesis` with `elicited (owner)` rows (the default when nothing else arrives); (c) write `record: hypothesis` from the brief alone, mapping assumed jobs and outcomes each labelled `estimate` and tied to an `RQ#`; or (d) write `.considered/INTERVIEW-PLAN.md` from `assets/templates/INTERVIEW-PLAN.md` for outside research, alongside a hypothesis record.
3. Each request in a batch carries the agent's **recommended answer**, worded so "yes" accepts it, plus what it unblocks. A recommended answer about *people* is always `estimate`: "yes" records an assumption, never evidence.
4. Re-score after any new evidence.
5. If the score reaches 6 or above but with fewer than three distinct observed sources, record `jobs-score: <n>/12 (user-accepted)` and carry each 0-scored dimension as an `A#` with its impact and validation path. `frame` inherits those `A#` rows. `user-accepted` applies only to evidenced records (score ≥ 6); below 6 the only routes are hypothesis or interview plan.
6. If no new evidence arrives and the score remains below 6, run the jobs interview (§4c) or, with no owner to ask, write `record: hypothesis`, map assumed jobs and outcomes each labelled `estimate`, and assign each gap an `RQ#` with a gap type (see §4b).
7. Never map outcomes below 6 without a recorded hypothesis state or user-accepted score. An unrecorded low score is the same defect as an invented quote.

### 4b. Gap types

Each gap or `RQ#` is typed by how it resolves:

| Gap type | How it resolves | Example |
| --- | --- | --- |
| `desk` | Analytics, tickets, docs: the agent looks it up | "What is the current close time?" → pull the analytics event |
| `interview` | A human in the loop supplies the answer | "Why do they abandon at Confirm?" → ask the performer |
| `probe` | Put a rough artifact in front of performers and observe | "Would a reminder before close help?" → show a wireframe |
| `task` | Access or a data pull first | "How many support tickets mention X?" → request the export |

The agent never asks the user for a fact it can look up. A `desk` gap the agent can resolve is not a gap; resolve it before presenting the batch.

### 4c. The jobs interview

Use when there is no research. The owner answers, the skill drafts, the owner decides. The output is `record: hypothesis`.

Ask these seven questions as one numbered batch, in plain text if the host has no structured question interface (`questions: text`, `references/workflow.md` §5):

1. When does the need come up? Describe the last time: where the person was, what had just happened, what triggered it.
2. What is the struggle? What goes wrong or costs them time, money, or standing in that moment.
3. What do people do today instead? A tool, a spreadsheet, a person they ask. Doing nothing is always an option; say if that is what most do.
4. What does "done" look like? What would make them say it worked.
5. What worries stop a switch? Cost, effort, risk, habit, what others will think.
6. Who else is involved or decides? Who approves, pays, uses, or is affected.
7. What would prove us wrong? What would you see if this is not the problem people have.

Then draft 2 to 5 candidate job statements, each in the form "When ..., I want to ..., so I can ...". Each carries a functional line, a social line, an emotional line, and a `Wrong if:` line (`JOB-11`). Present them to the owner, who confirms, edits, or ranks them. The confirmed top candidate becomes the Main job; the rest become related jobs or are dropped.

Record the answers as the evidence ledger:

- One `elicited (owner)` row per answer, locator `owner interview Q1` to `Q7`. These rows cap every dimension they support at 1 and never meet the evidenced threshold alone.
- Write `record: hypothesis`. Every job carries `confidence: assumed` and an `RQ#` naming what real research would confirm, typed `interview`, `probe`, or `desk`.
- Q3 supplies the alternatives rows (`C#`), Q5 the anxiety and habit forces, Q7 the `Wrong if:` lines.

The interview does not make the owner's answers true. It makes them visible, owned, and checkable.

## 5. Statement grammar

A job statement is: **verb + object + optional clarifier**, present tense, from the performer's point of view, with no product, feature, channel, or technology in it (`JOB-01`).

Altitude test, applied to every candidate:

- Too high: it would still be true if the product disappeared and the performer changed careers ("succeed at work", "be organized"). Move down one level by asking what they are trying to get done this week.
- Too low: it names an interface action or a step of a solution ("click export", "upload the PDF"). Move up by asking why that step exists.
- Right: a person could tell you when they last did it and whether it went well.

Banned verbs and nouns in job and outcome statements, because they hide the work or embed a solution: `manage`, `handle`, `deal with`, `leverage`, `optimize`, `streamline`, `use`, `engage with`, `experience`, `utilize`, `app`, `dashboard`, `feature`, `platform`, `AI`. Replace with the observable action they stand for. Banned-verb and adjective leads run on job and outcome statements only, never on ledger verbatims.

Falsifier, required on every job statement (main job and each related job): one line, `Wrong if: <the observation that would show this job is not the one being hired>`. A job with no falsifier is a slogan (`JOB-11`).

Context sentence, optional and recorded beside the statement: `When <situation>, <performer> needs to <job>, so they can <progress>.` The situation must come from an `E#`; if it does not, mark it `estimate`.

## 6. The job map

Map the main job in stages, then steps. A stage is a phase of intent; a step is a single action a performer takes inside it. Never list a screen as a step.

Use these eight stages as the default lens. Rename a stage in the performer's vocabulary when evidence supports it; never add a ninth to hold a solution.

| Stage | The performer is trying to |
| --- | --- |
| Define | decide what the goal is this time and what inputs it needs |
| Locate | gather the inputs, people, and information |
| Prepare | set up the inputs and the environment |
| Confirm | check that everything is ready before committing |
| Execute | carry out the core of the job |
| Monitor | judge whether it is going well |
| Modify | correct course when it is not |
| Conclude | finish, hand off, and record the result |

For each stage, record the current workaround, the evidence, and whether it breaks today. Name one break stage: the stage with the strongest observed failure. That stage is the default candidate for the first surface.

## 7. Outcomes

An outcome is a measurable criterion the performer uses to judge a step (`JOB-02`).

Grammar: **direction + metric + object + optional clarifier**. Direction is `minimize` or `increase`. Metric is time, likelihood, count, effort, or error. No adjectives: `easy`, `fast`, `intuitive`, `seamless`, `simple`, `quick` are rejected.

Each `O#` row records: stage, statement, evidence ids, evidence status, and **Measure** (how improvement would be observed after ship: a task time, an error count, an event, a support-ticket class). An outcome without a measure is allowed and flagged `measure: none`; `frame` then cannot score PS5 at 2 from it.

Keep the list honest, not long. Six to fifteen outcomes for the main job is typical. An outcome that no evidence row supports is either deleted or carried as `estimate`.

## 7b. Job dimensions

A main job may carry `emotional` and `social` rows alongside the functional statement. Record them in the **Dimensions** section of `JOBS.md`:

| Dimension | What it captures | Feeds |
| --- | --- | --- |
| Functional | The observable progress the performer seeks | `operate`, `analyze`, `read` |
| Emotional | How the performer wants to feel while doing it (or avoid feeling) | `experience`, `persuade` structure |
| Social | How the performer wants to be regarded by others while doing it | `persuade` structure |

Each row carries an evidence status (`observed`, `reported`, `estimate`). Emotional and social rows may shape `experience` and `persuade` structure (what to reassure, where, and the order of objections). They are never the source of a rendered claim. `HON-01` still requires a supplied fact for every claim.

## 7c. Anti-needs

Anti-needs are hard limits the performer will not tolerate. Record them as `X#` in the **Anti-needs** section of `JOBS.md`:

| ID | Anti-need | Evidence |
| --- | --- | --- |
| X1 | `<what the performer will not accept>` | `<E#>` |

Anti-needs carry into `FRAME.md` as constraints (PS7) and into `critique` as a check. They are not outcomes; they are bounds. An outcome that violates an anti-need is a removal candidate.

## 8. Forces and alternatives

Record forces for the current way of doing the job, each as `F#` citing `E#`:

| Force | Question it answers |
| --- | --- |
| Push | What about the current situation is failing them? |
| Pull | What do they imagine a better way gives them? |
| Anxiety | What worries them about changing? |
| Habit | What keeps them doing it the current way? |

Record alternatives as `C#`: direct products, adjacent tools, spreadsheets, paper, a person they ask, and doing nothing. Doing nothing is always a row. Name the hire moment (the point they choose a way to do the job) separately from the use moment (each time they actually do it); a surface that wins the hire and loses the use fails.

## 9. Priority

Priority comes from data when data exists and is labeled an estimate when it does not (`JOB-06`).

- **With survey data** (`measured`): run `node <skill-dir>/bin/considered.mjs jobs score <survey.csv>`. Respondents rate each outcome's importance and current satisfaction on a 1 to 5 scale. Importance and satisfaction are the share of respondents answering 4 or 5, scaled to 0 to 10. Opportunity = importance + max(importance − satisfaction, 0). The script reports n per outcome and refuses rows flagged synthetic. Record the output path and n in `JOBS.md`.
- **Without survey data**: rank outcomes by evidence strength (count of `observed` rows across distinct performers) and severity of the break stage. At equal evidence, an outcome checked on every use outranks one that applies to a rare case. Label the column `rank: estimate`. Never print an opportunity number that was not computed from responses.
- **No helper available**: compute by hand from the same formula, show the arithmetic, and label `check: blocked` for the script.

Conventional reading of computed scores: above 10 is underserved, above 15 is severely underserved, satisfaction above importance is overserved. These are reading aids, not gates.

## 10. Scope ledger

Every surface candidate and feature cites an `O#` it serves, or is listed `not job-driven` with a reason. Record this in the **Scope ledger** section of `JOBS.md`:

| Candidate or feature | Serves | Or |
| --- | --- | --- |
| `<name>` | `O#` | |
| `<name>` | | `not job-driven`: `<reason>` |

This is the deletion test at product level: a candidate that serves no `O#` and is not marked `not job-driven` is a removal candidate.

## 11. Surface candidates and handoff to `frame`

`jobs` ends by proposing surfaces, not designing them.

The **Surface candidates** table in `JOBS.md` lists, per candidate: surface id, performer, job stage, top outcomes (`O#`), likely mode, and why this surface before the others. One candidate is marked `next`.

`frame` does four additional things with the record:

1. Writes a **Job trace** block: performer `J#`, stage, outcomes `O#`, and the `jobs-score`.
2. Scores PS1, PS4, PS5, and PS8 citing `J#`, `O#`, or `E#`. A 2 on PS5 requires an outcome with a measure; a 2 on PS8 requires an `observed` or `reported` row describing the current workaround (`JOB-09`). From a `record: hypothesis` record, these scores cap at 1.
3. Adds an **Outcome** column to the question inventory. Every P0 and P1 question names the `O#` it serves, or states `not job-driven` with a reason (`JOB-09`). Accessibility, compliance, security, and legal questions are a `constraint` class, exempt from `JOB-09` without annotation.
4. Copies inherited `A#` rows from `JOBS.md` instead of re-asking them.

The decision sentence is still written in `FRAME.md`. A job is not a decision; the surface decides how the performer advances one stage of it.

`critique` receives the Job trace block as a supplied fact in `REVIEW-PACKET.md`, never the evidence ledger or the build rationale. `document` records the served outcomes and their measures in `DESIGN.md` so the result can be checked after ship.

## 11b. Downstream use

Every seam below runs on every surface. There is no run without a record: `frame` routes to `jobs` first (§1).

**frame.** The Job trace carries the arrival state (from the job story's *When* clause) and the exit state (from *so I can*). From a `record: hypothesis` record, the arrival state holds only situational facts; any feeling stays an `A#` and never drives a `harden` requirement. The mode is proposed from the candidate's hire/use moment: hire → `persuade`, use → `operate` / `analyze` / `read`; an override states why. The break stage becomes a P0 question in `frame`. Every supplied fact the person checks at that stage (price, platform, size limit) renders whole in the first viewport, never only behind an input or in a later zone. With two performers and two break stages, `frame` names which one holds P0 and gives the other's break-stage action a default place on the same view, or splits the surface. It never puts one performer's break stage behind a drill so the other's read stays clear. A P0 question serves one outcome. A second outcome, especially a rare case, becomes its own P1 question.

**harden.** Every anxiety force `F#` is answered by an element (preview, undo, status, reassurance) or disclosed as unanswered. Anti-needs `X#` become state and extreme checks. An anti-need about prominence ('quiet', 'not a verdict') also caps the tier of the element it governs in `structure`, and the P0 element may not restate that element. A hypothesis-sourced feeling is never a hard requirement.

**subtract.** A `Q#` serving no `O#` and not marked `not job-driven` (and not a constraint-class question) is a removal candidate.

**existing surface.** A job coverage table records which stages and outcomes the surface serves, and where it breaks.

**critique.** The reviewer packet carries the Job trace only (with the record state, `evidenced` or `hypothesis`) — no ledger, no quotes. The reviewer judges outcome fit for the named performer and stage inside the existing dimensions. On a hypothesis record the reviewer also runs `JOB-12` (below). A surface reviewed with no job record at all is `JOB-13`.

**no added facts (`JOB-12`).** A hypothesis record, elicited or not, may choose and order what the surface shows. It never adds a fact. Every product behaviour that copy, an example, a demo caption, or sample data states must trace to the brief or to `PRODUCT.md`: what the product does, what it supports, how fast, how much, for whom. A job statement, a force, an owner answer, or an outcome is a reason to show a supplied fact first or larger; it is not a source for a new one. `compose` checks this as it writes each line of copy and each sample value. `critique` checks it again as part of `HON-01` and `HON-03`: list every behaviour the surface states, and for each name the brief or `PRODUCT.md` line that supplies it. A behaviour with no source is an S2 finding. The fix is to delete the line or render it as unset or illustrative, not to cite the job record.

**vocabulary.** Candidate labels come from `observed` or `measured` verbatim rows only. A performer's ordinary word is not a quote or a claim (`HON-01`, `JOB-08`). Hypothesis rows do not supply labels.

**document.** `DESIGN.md` gains an "Outcomes served" table (Outcome, Statement, Measure, Signal, Acceptance check, Confidence) and an optional "Build hand-off" section: the job story, job stories tied to `O#` (at most about 10), vertical slices (break stage first, demoable alone, with blocked-by), the test seam, and out of scope. No file paths, no tracker publishing.

**Post-ship.** If the measure does not move, reopen `jobs` and record the failed `O#` and whether the arrival state was assumed.

## 11c. Revisits

A job record is a dated claim, not a permanent one. Every `JOBS.md` carries `Revisit by: YYYY-MM-DD` at the start of a line in the header block, and a `Revisit when:` list. The default triggers are:

- new research is supplied (notes, tickets, a survey, observed sessions, an owner correction);
- a `Wrong if:` observation is seen, whether in research or after ship.

A hypothesis record's date is its shelf life: set it from the cost of being wrong, usually a few weeks. When the date or a trigger arrives, re-run `jobs`:

1. **Diff against the current record.** Read the existing `JOBS.md` first. State what changed: new `E#` rows, changed statuses, jobs whose `Wrong if:` was seen.
2. **Keep ids stable.** Never renumber `J#`, `O#`, `E#`, `F#`, `C#`, or `X#`. New items take the next free number.
3. **Retire, never delete.** A job the new evidence replaces gets `status: retired` and a one-line reason with the date. It stays in the file.
4. **List affected decisions.** Scan every `.considered/<surface-id>/FRAME.md` Job trace and report each surface that cites a changed or retired job, with its decision sentence. These are the surfaces to reconsider. `frame` is not rewritten silently.
5. **Reset the date.** Write a new `Revisit by:`.

An owner interview run again is a revisit: new `elicited (owner)` rows are added beside the old ones, which stay.

## 12. Red flags — stop and reread the route

| Rationalization | Reality |
| --- | --- |
| "I know these users; I'll write the jobs and add quotes later" | A map built before its ledger is a persona with extra steps. Ledger first (`JOB-03`). |
| "This generated interview sounds realistic enough to cite" | Synthetic evidence never counts. It may shape a plan; it cannot support a claim (`JOB-05`). |
| "The quote is close enough to what they said" | Verbatim or `paraphrase`. Close enough is a fabrication with good manners (`JOB-04`). |
| "Users want it easy and fast" | That is an adjective, not an outcome. Name the time, error, or effort and its object (`JOB-02`). |
| "I'll estimate importance and satisfaction from the interviews" | Scores come from responses with an n. Anything else is `rank: estimate` (`JOB-06`). |
| "The buyer and the daily user want the same thing" | Different performers, different maps (`JOB-07`). |
| "The job is to use our dashboard" | That is the solution wearing the job's name (`JOB-01`). |
| "Mandated users can't leave, so forces don't matter" | They leave by working around you. Map the workarounds (`JOB-10`). |
| "The hypothesis jobs are good enough to render as claims" | A `record: hypothesis` record caps PS scores at 1 and nothing from it renders as a claim about people (`HON-01`, `JOB-08`). |
| "Emotional evidence tells us what to say" | Emotional and social rows shape structure, not rendered claims. A claim still needs an `observed` or `measured` fact (`HON-01`). |
| "An `observed` row with no source locator is fine" | A quoted or observed row without a locator is unverifiable. `jobs lint` leads on it (`JOB-04`). |
| "The arrival state says users feel anxious, frustrated, delighted" | From a `record: hypothesis` record, feelings are `A#`, not facts. The arrival state holds situational facts only; feelings stay assumptions and never drive `harden` requirements as given. |
| "The owner told me the product does X, so the copy can say X" | An owner answer is `elicited (owner)`: reported, never observed. It decides what to show first, not what is true. Behaviour stated on the surface traces to the brief or `PRODUCT.md` (`JOB-12`). |
| "There is no research, so I'll skip `jobs`" | The stage is required. Run the owner interview (§4c); the record is a labelled hypothesis. |
| "The build hand-off should be a full PRD with file paths and tickets" | The hand-off is design-led, not a PRD. Job stories, vertical slices, the test seam, and out of scope. No file paths, no tracker publishing. A builder or ticketing skill consumes it. |

Symptoms: `JOBS.md` has outcomes but no `E#` rows; quotes with no locator; an opportunity number with no n; a job statement containing a product noun; a surface candidate that cites no outcome; a hypothesis record rendering claims about people; emotional rows driving `harden` requirements as given; an arrival state that names feelings from a hypothesis record; a build hand-off that reads as a PRD with file paths and tracker entries.

## 13. Rule catalog

Guidance rules. No command emits them except where `jobs lint` names a lead; leads are for the author to resolve, never verdicts.

All JOB rules except `JOB-04`, `JOB-05`, `JOB-11` and `JOB-12` are provisional (S3 leads) until an evaluation promotes them. `JOB-04` and `JOB-05` are S1 honesty rules, not taste. `JOB-11` and `JOB-12` are S2 now that the stage is required.

Checked by `jobs lint` from `JOBS.md`: `JOB-01` to `JOB-06`, `JOB-08`, `JOB-11`, and the record-state, `elicited (owner)` and `Revisit by:` leads (reported under `JOB-03`). Review-only, read by the reviewer or the composing agent: `JOB-07`, `JOB-09`, `JOB-10`, `JOB-12`, `JOB-13`. `JOB-12` is about the built surface, not the record, so no JOBS.md check can see it.

| ID | Rule | Severity |
| --- | --- | --- |
| `JOB-01` | Job statements are verb plus object plus optional clarifier, and name no product, feature, channel, or technology. | S3 |
| `JOB-02` | Outcome statements carry direction, metric, and object; adjectives are rejected. | S3 |
| `JOB-03` | Every job, outcome, force, and alternative cites at least one evidence row, or is labeled `estimate` and carried as an assumption. | S3 |
| `JOB-04` | Quotes are verbatim with a source id and locator; paraphrase is labeled and treated as reported. | S1 |
| `JOB-05` | Synthetic material never supports a claim, a gate score, or a priority. | S1 |
| `JOB-06` | Opportunity numbers are computed only from survey responses with n reported; otherwise the rank is labeled an estimate. | S3 |
| `JOB-07` | One performer per job map; buyers, approvers, and daily users are mapped separately. | S3 |
| `JOB-08` | In a section explicitly marked as copy, no `E#`/`O#`/`J#` ids, the eight map-lens stage names (Define, Locate, Prepare, Confirm, Execute, Monitor, Modify, Conclude), participant quotes presented as testimony, or outcome statements as copy. A performer's ordinary word is not a hit. | S3 |
| `JOB-09` | When a job record exists, every P0 and P1 question names the outcome it serves or states why it is not job-driven, and PS5 and PS8 scores cite their evidence. Accessibility, compliance, security, and legal questions are a `constraint` class exempt from this rule. | S3 |
| `JOB-10` | In a mandated context, switching is replaced by workarounds, intermediaries, and abandonment, each with evidence or labeled estimate. | S3 |
| `JOB-11` | Every job statement, main and related, carries one `Wrong if:` line naming the observation that would show it is not the job being hired. | S2 |
| `JOB-12` | A hypothesis record, elicited or not, may choose and order what the surface shows but never adds a fact. Every product behaviour stated in copy, examples, demo captions, or sample data traces to the brief or `PRODUCT.md`. | S2 |
| `JOB-13` | Surface reviewed without a job record. Reported by `critique` for a review-only request on an existing surface; it does not block. | S3 |

`JOB-08` extends `HON-06`. `JOB-04` and `JOB-05` sit beside `HON-01`: a rendered claim about what people say or need is a material claim and must trace to an `observed` or `measured` row.

### Provisional status

The manifest schema does not accept a `provisional` key. JOB-01..03, 06..10 and 13 ship as S3 leads (provisional) until an evaluation promotes them. `JOB-04` and `JOB-05` are S1 because they are honesty rules, not taste; `JOB-11` and `JOB-12` are S2.
