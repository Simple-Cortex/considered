# Jobs

**Status:** ready
**Context:** market
**jobs-score:** `9/12`

## Evidence ledger

| ID | Source | Locator | Performer | Verbatim or observation | Status |
| --- | --- | --- | --- | --- | --- |
| E1 | none | n/a | diner | Diner: 'I want to know if a place is worth going back to.' | estimate |
| E2 | none | n/a | diner | Diner: ‘I want refunds.’ | estimate |
| E3 | none | n/a | claimant | Claimant rereads the "Pending" label and does not know what it means. | estimate |
| E4 | none | n/a | claimant | The status is described as ‘Pending’ for weeks. | estimate |
| E5 | none | n/a | claimant | Claimant checks the portal; it doesn't say why. | estimate |
| E6 | none | n/a | claimant | Claimant thinks 'my claim vanished' after the update. | estimate |
| E7 | none | n/a | claimant | The note reads "status unchanged since Tuesday" on every visit. | estimate |
| E8 | none | n/a | diner | Diner: "refunds" | estimate |

## Jobs gate

| # | Dimension | 0 | 1 | 2 | Score | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| JG1 | Performer named | | | | 2 | E1 |
| JG2 | Main job stated | | | | 2 | |
| JG3 | Evidence observed | | | | 2 | E1 E2 E3 |
| JG4 | Map covered | | | | 1 | |
| JG5 | Outcomes measurable | | | | 1 | |
| JG6 | Alternatives known | | | | 1 | E3 |

**Total:** `9` / 12

## Main job (J1)

**Statement:** `close a client's books for the month on time`
**Wrong if:** a client closes the month on time without chasing receipts, so late receipts are not what holds the close up.

## Outcomes (J1)

| ID | Stage | Outcome | Evidence | Status | Measure | Rank |
| --- | --- | --- | --- | --- | --- | --- |
| O1 | Locate | minimize the time spent collecting missing receipts from a client | E1 | observed | days from month end to last receipt | 14.7 |
| O4 | Monitor | minimize the likelihood a broken bank feed goes unnoticed until close | E2 | observed | feed-break tickets per close | 12.2 |

**Rank method:** `jobs score` on `research/responses.csv`, n = 40

## Forces

| ID | Force | Statement | Evidence |
| --- | --- | --- | --- |
| F1 | push | Chasing receipts eats the first week of every month | E1 |

## Alternatives

| ID | Alternative | Hire moment or use moment | Why it wins today | Why it fails | Evidence |
| --- | --- | --- | --- | --- | --- |
| C1 | doing nothing | use | no setup | close slips | estimate |
| C2 | personal spreadsheet | use | flexible, already known | no reminders | E3 |
