# Jobs

**Status:** ready
**Record:** evidenced
**jobs-score:** `8/12`

## Evidence ledger

| ID | Source | Locator | Performer | Verbatim or observation | Status |
| --- | --- | --- | --- | --- | --- |
| E1 | interview P1 | 00:06:10 | freelance bookkeeper | Chases receipts three times a month. | observed |
| E2 | analytics event | checkout_abandon, query Q-12 | online shopper | User abandoned checkout after 45 seconds. | observed |

## Jobs gate

| # | Dimension | 0 | 1 | 2 | Score | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| JG1 | Performer named | | | | 2 | E1 |
| JG2 | Main job stated | | | | 2 | |
| JG3 | Evidence observed | | | | 2 | E1 |
| JG4 | Map covered | | | | 0 | |
| JG5 | Outcomes measurable | | | | 1 | |
| JG6 | Alternatives known | | | | 1 | |

**Total:** `8` / 12

## Main job (J1)

**Statement:** `close a client's books for the month on time`
**Wrong if:** a client closes the month on time without chasing receipts, so late receipts are not what holds the close up.

## Outcomes (J1)

| ID | Stage | Outcome | Evidence | Status | Measure | Rank |
| --- | --- | --- | --- | --- | --- | --- |
| O1 | Locate | minimize the time spent collecting receipts | E1 | observed | days | rank: estimate |

## Alternatives

| ID | Alternative | Hire moment or use moment | Why it wins today | Why it fails | Evidence |
| --- | --- | --- | --- | --- | --- |
| C1 | doing nothing | use | no setup | close slips | estimate |
