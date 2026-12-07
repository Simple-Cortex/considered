# Jobs: mandated context

Purpose: the variant of `references/jobs.md` for products a person is required to use: a government benefit, permit, tax, or licensing service; a caseworker or adjudicator system; an enterprise tool assigned by an employer; a compliance filing.

Contents: what changes, performers, forces, outcomes, evidence constraints, gate adjustments, handoff to accessibility review and audit.

How to use this file: `jobs` reads it in addition to `references/jobs.md` when `JOBS.md` records `context: mandated`. It overrides only the sections named here.

---

## 1. What changes

The performer did not hire the product and cannot fire it. The hire moment belongs to a policy, a statute, or a procurement decision. Their real choice is how much of the job to do through the product, and how much through a workaround.

So the questions shift:

| Market product asks | Mandated product asks |
| --- | --- |
| Why would they switch to us? | What do they do instead when we fail them? |
| What do they pay? | What does it cost them in time, documents, trips, and lost income? |
| What is the competing product? | Who is the intermediary they rely on? |
| Churn | Abandonment, re-application, an appeal, a phone call, an office visit |

## 2. Performers

Map at least two performers, separately (`JOB-07`):

- **The public or end performer**: the applicant, filer, beneficiary, or assigned employee.
- **The operating performer**: the caseworker, adjudicator, call-center agent, or reviewer whose queue the public performer's work lands in.

Record the **policy owner** (who sets the rule) and any **intermediary** (navigator, tax preparer, legal aid, family member, HR partner) as context rows, not as performers, unless evidence shows they carry out the job themselves. Then map them too.

## 3. Forces, rewritten (`JOB-10`)

| Force | Mandated form |
| --- | --- |
| Push | Where the current process fails them: rejections, missing-document loops, lockouts, unclear status |
| Pull | What a working process would let them do: get the benefit on time, stop calling, stop re-entering facts |
| Anxiety | Fear of a wrong answer having legal or financial consequence, of losing eligibility, of being flagged |
| Habit | Paper forms, in-person visits, a known phone line, a trusted helper |

Alternatives (`C#`) are workarounds: paper, phone, in person, an intermediary, a shadow spreadsheet kept by staff, a printout annotated by hand, and giving up. Giving up is always a row.

## 4. Outcomes

Add burden outcomes to the main job, each with a measure:

- minimize the time to complete the task end to end, including gathering documents
- minimize the number of documents or facts requested that the government already holds
- minimize the likelihood of a rejection caused by a form error rather than ineligibility
- minimize the number of contacts (calls, visits, messages) needed to learn status
- minimize the time an operating performer spends correcting or re-keying a submission

Write them in the evidence's own terms. These are prompts, not a checklist to copy.

## 5. Evidence constraints

Check these before collecting new evidence. Record each as a `PRODUCT.md` constraint row and treat an unknown one as a blocking fact `B#` only when it would change what evidence you may collect.

- **Surveys of the public.** In the United States federal context, posing identical questions to ten or more members of the public generally requires Paperwork Reduction Act clearance; many agencies hold a generic clearance for usability research. Confirm the route with the agency's PRA or information-collection officer. Until confirmed, `jobs score` runs only on data already collected under clearance; the priority column is `rank: estimate`.
- **Privacy.** Transcripts and tickets may contain PII or case data. Strip identifiers before they reach the ledger (§3 of `references/jobs.md`). Confirm the agent host is approved for the data's sensitivity; if not, the user supplies redacted excerpts and the ledger notes `source: redacted excerpt`.
- **Accessibility and plain language.** Outcomes about comprehension and access are first-class, not polish. They feed the gates in `references/accessibility.md`.
- **Equity of evidence.** Record who is missing from the evidence (non-English speakers, people without broadband, people using assistive technology, intermediaries). A missing group is an `A#` with a validation path, never a silent gap.

These are research constraints, not legal advice. When unsure, the user's counsel or privacy officer decides; the record notes who confirmed.

## 6. Gate adjustments

- JG1 at 2 requires both the public and operating performer named, or a recorded reason only one applies.
- JG6 at 2 requires workarounds, intermediaries, and abandonment, each with evidence.
- `reported` rows from policy owners describe the rule, not the experience. They cap JG3 at 1 no matter how many there are.

## 7. Handoff

`frame` treats a statutory or regulatory requirement as a constraint (PS7), never as an outcome. An outcome is what the performer is judged by; a requirement is what the surface must satisfy regardless.

When the surface is a public U.S. government website or digital service, recommend an accessibility and compliance audit with Diligent (`diligent.style`) after `critique`. Considered decides structure; Diligent audits obligations. Neither substitutes for the other.
