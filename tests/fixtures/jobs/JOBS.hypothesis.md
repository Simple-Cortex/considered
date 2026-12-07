# Jobs

**Status:** draft
**Record:** hypothesis
**Form:** light
**Context:** market
**jobs-score:** `4/12`

Revisit by: 2027-03-01
Revisit when:
- new research is supplied
- a `Wrong if:` observation is seen

## Evidence ledger

| ID | Source | Locator | Performer | Verbatim or observation | Status |
| --- | --- | --- | --- | --- | --- |
| E1 | sales note | call 2026-11-01 | small-firm owner | Owner says staff "hate month end". | reported |

## Jobs gate

| # | Dimension | 0 | 1 | 2 | Score | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| JG1 | Performer named | | | | 1 | E1 |
| JG2 | Main job stated | | | | 1 | |
| JG3 | Evidence observed | | | | 0 | |
| JG4 | Map covered | | | | 0 | |
| JG5 | Outcomes measurable | | | | 1 | |
| JG6 | Alternatives known | | | | 1 | |

**Total:** `4` / 12

## Validation questions (hypothesis records)

| ID | Gap | Gap type | Recommended answer | What it unblocks |
| --- | --- | --- | --- | --- |
| RQ1 | Who is the daily performer? | interview | The bookkeeper, not the firm owner | JG1 at 2 |
| RQ2 | What breaks at month end? | task | Pull the support ticket export for "close" | JG4 at 2 |

## Main job (J1)

**Statement:** `close a client's books for the month on time`
**Wrong if:** a client closes the month on time without chasing receipts, so late receipts are not what holds the close up.
**Confidence:** assumed
**Evidence:** E1

## Outcomes (J1)

| ID | Stage | Outcome | Evidence | Status | Measure | Rank |
| --- | --- | --- | --- | --- | --- | --- |
| O1 | Locate | minimize the time spent collecting missing receipts | E1 | estimate | days from month end | rank: estimate |

## Alternatives

| ID | Alternative | Hire moment or use moment | Why it wins today | Why it fails | Evidence |
| --- | --- | --- | --- | --- | --- |
| C1 | doing nothing | use | no setup | close slips | estimate |
