---
name: "considered-init"
description: "Use when starting Considered work in a workspace that has no `.considered/PRODUCT.md` yet, or when the recorded product context is stale, contested, or missing facts a later surface depends on."
---

# Considered: init

Stage `init` of the Considered chain. The root skill (`../../SKILL.md`) routes; this file only names the contract.

**Required input:** brief or product request, workspace root, optional source target.

**Durable output:** `.considered/PRODUCT.md` (evidence, constraints, assumptions, blockers), then the start of `.considered/JOBS.md`.

**Read, in order:**

1. `../../references/workflow.md` §1 (paths), §2 (question and assumption protocol), §4 `init`, §5 (all-host fallback).
2. `../../assets/templates/PRODUCT.md`.
3. Any existing `.considered/PRODUCT.md` and design-system evidence before adding claims.

**After PRODUCT.md** (`../../references/workflow.md` §4 `init` steps 6 to 8), each with its reason:

1. Run `node <skill root>/scripts/doctor.mjs` and relay any fix lines to the user verbatim, especially the Rust companion install command. Why: the checks run slower without the companion, and the user should know.
2. Start `jobs`; with no research, run the jobs interview. Why: every surface is framed from a job record.
3. Offer to add the CI check by copying `assets/templates/considered-ci.yml` to `.github/workflows/considered.yml`. Why: it keeps the records honest after the session.

Re-running `init` resumes at the first incomplete step.

**Interview trigger:** when available evidence would leave `PRODUCT.md` substantially empty, ask one numbered batch of objective questions first — see §4 `init` step 4.

**Block only when** no writable artifact root exists, or the product and delivery cannot be identified even provisionally. Otherwise record `A#` assumptions and continue.

Next stage: `jobs`, then `frame` for a named surface.
