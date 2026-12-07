---
name: "considered-jobs"
description: "Use before any surface is framed and `.considered/JOBS.md` does not exist or is due for a revisit. Use when the user asks what to build, which feature or outcome to prioritize, or why people are not adopting a product; when interview notes, transcripts, support tickets, or survey exports are supplied; when there is no research and an owner interview is the only way to start; when the brief gate cannot score the human, frequency, success, or current state from evidence; or when the product is mandated and people must use it. Skip only for a review-only request on an existing surface."
---

# Considered: jobs

Required stage `jobs` of the Considered chain (`init → jobs → frame → ...`), upstream of `frame`. The root skill (`../../SKILL.md`) routes; this file only names the contract.

**Required input:** a product or service, and either supplied evidence about the people who do the job, or the owner's agreement to answer the jobs interview.

**Durable output:** `.considered/JOBS.md` — evidence ledger, jobs score, performers, main job, job map, outcomes, forces, alternatives, surface candidates, assumptions, blockers. `.considered/INTERVIEW-PLAN.md` when the user chose outside research.

**Read, in order:**

1. `../../references/jobs.md` §1 to §11b.
2. `../../assets/templates/JOBS.md`; `../../assets/templates/INTERVIEW-PLAN.md` only below the gate.
3. `../../references/jobs-mandated.md` only when the context is mandated.
4. `../../references/workflow.md` §2 and §5 for the question protocol and host fallbacks.

**Jobs gate:** write the ledger, then score. Below 6 of 12, the default is a hypothesis record (assumed jobs and outcomes, each tied to an `RQ#`). With no research, run the jobs interview: one numbered batch of seven questions to the owner, then 2 to 5 candidate job statements the owner confirms, edits, or ranks. Its rows are `elicited (owner)`: reported, never observed. Never map outcomes below 6 silently. Synthetic material never counts.

**Revisit:** write `Revisit by: YYYY-MM-DD` and a `Revisit when:` list. Re-running `jobs` diffs against the current record, keeps ids stable, marks replaced jobs `status: retired`, and lists the FRAME decisions that cite a changed job.

**No added facts:** a hypothesis record may choose and order what the surface shows; it never adds a fact (`JOB-12`).

**Block only when** the evidence supplied cannot legally or ethically be processed on this host (consent, privacy, or information-collection clearance unknown and material), or no product or service can be identified even provisionally.
