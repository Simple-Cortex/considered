// Run: node tests/jobs.test.mjs   (from the skill root)
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdtempSync, rmSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(HERE, '..', 'scripts', 'jobs.mjs');
const FX = join(HERE, 'fixtures', 'jobs');
const work = mkdtempSync(join(tmpdir(), 'jobs-test-'));
const run = (...a) => {
  try { return { code: 0, out: execFileSync('node', [SCRIPT, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }; }
  catch (e) { return { code: e.status, out: (e.stdout || '') + (e.stderr || '') }; }
};

// score computes from responses and reports n.
const s = run('score', join(FX, 'responses.csv'), '--json');
assert.equal(s.code, 0);
const sj = JSON.parse(s.out);
assert.equal(sj.status, 'computed');
assert.equal(sj.respondents, 40);
for (const o of sj.outcomes) {
  assert.equal(o.n, 40);
  assert.equal(o.opportunity, Math.round((o.importance + Math.max(o.importance - o.satisfaction, 0)) * 10) / 10);
}
assert.equal(sj.outcomes.find(o => o.id === 'O3').reading, 'overserved');

// score refuses synthetic rows (JOB-05) and empty input (JOB-06).
const syn = run('score', join(FX, 'responses-synthetic.csv'));
assert.equal(syn.code, 2);
assert.match(syn.out, /synthetic/i);

// lint: clean fixture yields no S1 leads; bad fixture yields each family.
const good = JSON.parse(run('lint', join(FX, 'JOBS.good.md'), '--json').out);
assert.equal(good.counts.S1 || 0, 0, JSON.stringify(good.leads));
const bad = JSON.parse(run('lint', join(FX, 'JOBS.bad.md'), '--json').out);
const rules = new Set(bad.leads.map(l => l.rule));
for (const r of ['JOB-01', 'JOB-02', 'JOB-03', 'JOB-04', 'JOB-05', 'JOB-06']) assert.ok(rules.has(r), `expected ${r} lead`);
assert.equal(run('lint', join(FX, 'JOBS.bad.md'), '--gate').code, 1);

// JOB-11: a job statement with no "Wrong if:" line leads; fixtures that carry one do not.
assert.ok(!good.leads.some(l => l.rule === 'JOB-11'), `good fixture carries a falsifier: ${JSON.stringify(good.leads)}`);
const noFalsifier = JSON.parse(run('lint', join(FX, 'JOBS.no-falsifier.md'), '--json').out);
assert.ok(noFalsifier.leads.some(l => l.rule === 'JOB-11' && l.severity === 'S2'), `expected JOB-11 lead at S2 for a job with no Wrong if: ${JSON.stringify(noFalsifier.leads)}`);

// --sources: verbatim quotes pass; an altered quote is an S1 JOB-04 lead.
const withSrc = JSON.parse(run('lint', join(FX, 'JOBS.good.md'), '--sources', join(FX, 'sources'), '--json').out);
assert.equal(withSrc.counts.S1 || 0, 0, JSON.stringify(withSrc.leads));
const tmp = join(work, 'altered.md');
writeFileSync(tmp, readFileSync(join(FX, 'JOBS.good.md'), 'utf8').replace('the same three clients', 'my clients'));
const altered = JSON.parse(run('lint', tmp, '--sources', join(FX, 'sources'), '--json').out);
assert.ok(altered.leads.some(l => l.rule === 'JOB-04' && /not found verbatim/.test(l.message)));

// hypothesis record passes with no S1 leads.
const hyp = JSON.parse(run('lint', join(FX, 'JOBS.hypothesis.md'), '--json').out);
assert.equal(hyp.counts.S1 || 0, 0, `hypothesis fixture should have no S1 leads: ${JSON.stringify(hyp.leads)}`);

// hypothesis record with observed row lacking locator: exactly ONE JOB-04 lead.
const hypNoLoc = JSON.parse(run('lint', join(FX, 'JOBS.hypothesis-no-locator.md'), '--json').out);
const hypNoLocLeads = hypNoLoc.leads.filter(l => l.rule === 'JOB-04' && /locator/i.test(l.message));
assert.equal(hypNoLocLeads.length, 1, `expected exactly one JOB-04 locator lead, got ${hypNoLocLeads.length}: ${JSON.stringify(hypNoLocLeads)}`);

// emotional-row fixture passes with no S1 leads.
const emo = JSON.parse(run('lint', join(FX, 'JOBS.emotional.md'), '--json').out);
assert.equal(emo.counts.S1 || 0, 0, `emotional fixture should have no S1 leads: ${JSON.stringify(emo.leads)}`);

// JOB-08 leak fixture — ids and stage names used as labels in a copy section must lead.
const leak = JSON.parse(run('lint', join(FX, 'JOBS.job08-leak.md'), '--json').out);
assert.ok(leak.leads.some(l => l.rule === 'JOB-08'),
  `expected JOB-08 lead for copy section with ids/stage names: ${JSON.stringify(leak.leads)}`);

// JOB-08 non-hit — "Pending" in a copy section must NOT lead.
const pending = JSON.parse(run('lint', join(FX, 'JOBS.job08-pending.md'), '--json').out);
assert.ok(!pending.leads.some(l => l.rule === 'JOB-08'),
  `"Pending" must not trigger JOB-08: ${JSON.stringify(pending.leads)}`);

// record-state: evidenced with gate < 6 leads.
const evLow = JSON.parse(run('lint', join(FX, 'JOBS.evidenced-low-gate.md'), '--json').out);
assert.ok(evLow.leads.some(l => l.rule === 'JOB-03' && /evidenced.*below 6/i.test(l.message)),
  `expected JOB-03 lead for evidenced record with gate < 6: ${JSON.stringify(evLow.leads)}`);

// record-state: hypothesis with wrong confidence and bad gap type lead.
const hypBad = JSON.parse(run('lint', join(FX, 'JOBS.hypothesis-bad-confidence.md'), '--json').out);
assert.ok(hypBad.leads.some(l => l.rule === 'JOB-03' && /confidence must be assumed/i.test(l.message)),
  `expected JOB-03 lead for hypothesis wrong confidence: ${JSON.stringify(hypBad.leads)}`);
assert.ok(hypBad.leads.some(l => l.rule === 'JOB-03' && /Gap type.*magic/i.test(l.message)),
  `expected JOB-03 lead for bad gap type: ${JSON.stringify(hypBad.leads)}`);

// --sources: observed row with no quote marks raises S3 lead, but analytics event rows are skipped.
const obsNoQuote = JSON.parse(run('lint', join(FX, 'JOBS.observed-no-quote.md'), '--sources', join(FX, 'sources'), '--json').out);
const noQuoteLeads = obsNoQuote.leads.filter(l => /no quoted span/i.test(l.message));
assert.equal(noQuoteLeads.length, 1, `expected exactly one 'no quoted span' lead (for E1, not E2 analytics event): ${JSON.stringify(noQuoteLeads)}`);
assert.equal(noQuoteLeads[0].severity, 'S3', `'no quoted span' lead must be S3, got ${noQuoteLeads[0].severity}`);
assert.equal(noQuoteLeads[0].where, 'E1', `'no quoted span' lead must be for E1, got ${noQuoteLeads[0].where}`);

// JOB-08: "Confirm" as ordinary verb in a sentence must NOT lead.
const confirmVerb = JSON.parse(run('lint', join(FX, 'JOBS.job08-pending.md'), '--json').out);
assert.ok(!confirmVerb.leads.some(l => l.rule === 'JOB-08' && /confirm/i.test(l.message)),
  `"Confirm" as ordinary verb must not trigger JOB-08: ${JSON.stringify(confirmVerb.leads)}`);

// JOB-08: stage name used as a label in a table cell must lead.
const stageOnly = JSON.parse(run('lint', join(FX, 'JOBS.job08-stage-only.md'), '--json').out);
assert.ok(stageOnly.leads.some(l => l.rule === 'JOB-08' && /stage name.*label/i.test(l.message)),
  `expected JOB-08 lead for stage name as label: ${JSON.stringify(stageOnly.leads)}`);

// curly quotes in fabrication must be detected with --sources.
const curlyFab = JSON.parse(run('lint', join(FX, 'JOBS.curly-fabrication.md'), '--sources', join(FX, 'sources'), '--json').out);
const curlyLeads = curlyFab.leads.filter(l => l.rule === 'JOB-04' && /not found verbatim/i.test(l.message));
assert.ok(curlyLeads.length >= 2, `expected at least 2 curly-quote fabrication leads (reported + observed), got ${curlyLeads.length}: ${JSON.stringify(curlyLeads)}`);

// empty gap type is a lead.
const hypBad2 = JSON.parse(run('lint', join(FX, 'JOBS.hypothesis-bad-confidence.md'), '--json').out);
assert.ok(hypBad2.leads.some(l => l.rule === 'JOB-03' && /Gap type/i.test(l.message)),
  `expected JOB-03 lead for gap type issue: ${JSON.stringify(hypBad2.leads)}`);

// evidenced below 6 fires even with user-accepted.
const evLowAccepted = JSON.parse(run('lint', join(FX, 'JOBS.evidenced-low-gate.md'), '--json').out);
const evLowLeads = evLowAccepted.leads.filter(l => l.rule === 'JOB-03' && /evidenced.*below 6/i.test(l.message));
assert.equal(evLowLeads.length, 1, `expected exactly one JOB-03 evidenced-below-6 lead: ${JSON.stringify(evLowLeads)}`);


// Helpers for derived records.
const GOOD = readFileSync(join(FX, 'JOBS.good.md'), 'utf8');
const derive = (name, text) => { const f = join(work, name); writeFileSync(f, text); return f; };
const lintJson = (f, ...extra) => JSON.parse(run('lint', f, '--json', ...extra).out);
const SRC = join(FX, 'sources');

// A faithful quote whose inner quotation marks changed style is not a fabrication.
const innerQuote = lintJson(join(FX, 'JOBS.inner-quote.md'), '--sources', SRC);
assert.ok(!innerQuote.leads.some(l => l.rule === 'JOB-04'),
  `inner quotation-mark style must not raise JOB-04: ${JSON.stringify(innerQuote.leads)}`);
// Positive control: the same row with one word changed is a fabrication.
const innerAltered = derive('inner-altered.md', readFileSync(join(FX, 'JOBS.inner-quote.md'), 'utf8').replace('nothing else', 'nothing more'));
assert.ok(lintJson(innerAltered, '--sources', SRC).leads.some(l => l.rule === 'JOB-04' && /not found verbatim/.test(l.message)),
  'a changed word inside a quote with inner marks must raise "not found verbatim"');

// Inner-quote splitting: text injected between inner quotation marks is checked as part of the whole span.
const injected = derive('injected.md', GOOD.replace(
  '> "I chase the same three clients for receipts every month."',
  '> "I chase the same three clients "AND I WANT REFUNDS NOW" for receipts every month."'));
assert.ok(lintJson(injected, '--sources', SRC).leads.some(l => l.rule === 'JOB-04' && l.where === 'E1' && /not found verbatim/.test(l.message)),
  'injected inner quotation must raise "not found verbatim"');

// An estimate row with an invented quoted voice, and an unfilled row that claims evidence, are both S1 leads.
const voice = lintJson(join(FX, 'JOBS.estimate-voice.md'));
assert.ok(voice.leads.some(l => l.rule === 'JOB-04' && l.where === 'E1' && /quoted voice/.test(l.message)), `expected estimate-voice lead: ${JSON.stringify(voice.leads)}`);
assert.ok(voice.leads.some(l => l.where === 'E2' && /Unfilled row claims observed/.test(l.message)), `expected unfilled-claim lead: ${JSON.stringify(voice.leads)}`);

// Estimate-voice: single-quoted and curly-single voices fire; a quoted UI label or term does not.
const voices = lintJson(join(FX, 'JOBS.estimate-voices.md'));
const voiceLeads = voices.leads.filter(l => /quoted voice/.test(l.message));
assert.deepEqual(voiceLeads.map(l => l.where).sort(), ['E1', 'E2', 'E6', 'E7', 'E8'], `E1 single-quoted, E2 curly-single, E6 pronoun, E7 four words, E8 speaker prefix are voices: ${JSON.stringify(voices.leads)}`);
assert.ok(voiceLeads.every(l => l.rule === 'JOB-04' && l.severity === 'S1'));

// Unfilled row: observed/measured/reported claims are S1 JOB-04; estimate stays JOB-03.
const unfilled = lintJson(join(FX, 'JOBS.unfilled-claim.md'));
for (const [id, status] of [['E1', 'observed'], ['E3', 'reported']]) {
  assert.ok(unfilled.leads.some(l => l.rule === 'JOB-04' && l.severity === 'S1' && l.where === id && l.message.includes(`Unfilled row claims ${status} evidence`)), `${id} must claim ${status}: ${JSON.stringify(unfilled.leads)}`);
}
assert.ok(unfilled.leads.some(l => l.rule === 'JOB-03' && l.where === 'E2' && /Unfilled template row/.test(l.message)), `E2 estimate stays JOB-03: ${JSON.stringify(unfilled.leads)}`);
assert.ok(!unfilled.leads.some(l => l.where === 'E2' && l.rule === 'JOB-04'));

// Gate scores must be literal 0, 1 or 2; a blank or other value is a lead and --fix-total writes nothing.
for (const [name, cell] of [['blank', ''], ['three', '3'], ['word', 'two'], ['ticked', '`2`']]) {
  const bad = derive(`score-${name}.md`, GOOD.replace('| JG1 | Performer named | | | | 2 | E1 |', `| JG1 | Performer named | | | | ${cell} | E1 |`).replace('**Total:** `9` / 12', '**Total:** `1` / 12'));
  assert.ok(lintJson(bad).leads.some(l => l.rule === 'JOB-03' && l.where === 'JG1' && /JG1 score must be 0, 1 or 2/.test(l.message)), `${name} score must lead`);
  const before = readFileSync(bad, 'utf8');
  const fixed = run('lint', bad, '--fix-total', '--gate', '--json');
  assert.equal(readFileSync(bad, 'utf8'), before, `${name}: --fix-total must not write`);
  assert.equal(fixed.code, 1, `${name}: --gate must exit 1 when --fix-total cannot write`);
  assert.ok(/wrote nothing/.test(fixed.out), `${name}: --fix-total must say why`);
}

// A duplicated gate section is a lead, --fix-total does not write, and --gate exits non-zero.
const dupFile = derive('dup.md', readFileSync(join(FX, 'JOBS.duplicate-gate.md'), 'utf8'));
const dupBefore = readFileSync(dupFile, 'utf8');
const dup = lintJson(dupFile);
assert.ok(dup.leads.some(l => l.rule === 'JOB-03' && /JOBS\.md contains 2 gate sections; keep one/.test(l.message)), `duplicate gate must lead: ${JSON.stringify(dup.leads)}`);
const dupFix = run('lint', dupFile, '--fix-total', '--gate', '--json');
assert.equal(readFileSync(dupFile, 'utf8'), dupBefore, 'duplicate gate: --fix-total must not write');
assert.equal(dupFix.code, 1, 'duplicate gate: --gate must exit non-zero');
assert.ok(/wrote nothing/.test(dupFix.out));

// --fix-total never no-ops silently: a missing Total or jobs-score line is a lead naming the line, and --gate exits 1.
const noTotal = derive('no-total.md', GOOD.replace(/^\*\*Total:\*\*.*\n/m, ''));
const noTotalRun = run('lint', noTotal, '--fix-total', '--gate', '--json');
assert.equal(noTotalRun.code, 1);
assert.ok(JSON.parse(noTotalRun.out).leads.some(l => l.rule === 'JOB-03' && /could not write the Total line/.test(l.message)));
const noScore = derive('no-score.md', GOOD.replace(/^\*\*jobs-score:\*\*.*\n/m, ''));
const noScoreRun = run('lint', noScore, '--fix-total', '--gate', '--json');
assert.equal(noScoreRun.code, 1);
assert.ok(JSON.parse(noScoreRun.out).leads.some(l => l.rule === 'JOB-03' && /could not write the jobs-score line/.test(l.message)));
assert.equal(run('lint', derive('ok.md', GOOD), '--fix-total', '--gate').code, 0, 'a record that needs no change exits 0');

// --fix-total writes the gate sum, so the model never does the arithmetic.
{
  const f = join(work, 'JOBS.md');
  copyFileSync(join(FX, 'JOBS.bad-total.md'), f);
  const before = JSON.parse(run('lint', f, '--json').out);
  assert.ok(before.leads.some(l => /sum to/.test(l.message)), `bad total must be a lead: ${JSON.stringify(before.leads)}`);
  const after = JSON.parse(run('lint', f, '--fix-total', '--json').out);
  assert.ok(!after.leads.some(l => /sum to/.test(l.message)), `--fix-total must clear the total lead: ${JSON.stringify(after.leads)}`);
  assert.ok(!/\*\*Total:\*\*\s*`?3`?\s*\//.test(readFileSync(f, 'utf8')), 'file total must be rewritten');
}

// jobs-score is checked against the sum, and rewritten, in each accepted form.
const SCORE_FORMS = [
  ['bold', '**jobs-score:** `9/12`', /\*\*jobs-score:\*\* `4\/12`/],
  ['spaced', '**jobs-score:** `9 / 12`', /\*\*jobs-score:\*\* `4 \/ 12`/],
  ['plain', 'jobs-score: 9/12 (user-accepted)', /^jobs-score: 4\/12 \(user-accepted\)$/m]
];
for (const [name, line, rewritten] of SCORE_FORMS) {
  // Gate sums to 4 and Total says 4; only the jobs-score line (9) disagrees.
  const f = derive(`form-${name}.md`, GOOD.replace('**jobs-score:** `9/12`', line)
    .replace('| JG1 | Performer named | | | | 2 | E1 |', '| JG1 | Performer named | | | | 0 | E1 |')
    .replace('| JG2 | Main job stated | | | | 2 | |', '| JG2 | Main job stated | | | | 0 | |')
    .replace('| JG3 | Evidence observed | | | | 2 | E1 E2 E3 |', '| JG3 | Evidence observed | | | | 1 | E1 E2 E3 |')
    .replace('**Total:** `9` / 12', '**Total:** `4` / 12'));
  const leads = lintJson(f).leads;
  assert.ok(leads.some(l => /jobs-score says 9/.test(l.message)), `${name}: jobs-score must be checked against the sum: ${JSON.stringify(leads)}`);
  assert.ok(!leads.some(l => /Total says/.test(l.message)));
  run('lint', f, '--fix-total', '--json');
  assert.match(readFileSync(f, 'utf8'), rewritten, `${name}: jobs-score line must be rewritten`);
  assert.ok(!lintJson(f).leads.some(l => /sum to/.test(l.message)), `${name}: no sum lead after --fix-total`);
}

// A Total or jobs-score line outside the gate section and header block is never read or touched.
{
  const f = derive('scoped.md', GOOD.replace('\n## Jobs gate', '\n**Total:** `99` / 12\n\n## Jobs gate'));
  const out = run('lint', f, '--fix-total', '--json').out;
  const text = readFileSync(f, 'utf8');
  assert.ok(text.includes('**Total:** `99` / 12'), 'a Total line in another section must stay');
  assert.match(text, /\*\*Total:\*\* `9` \/ 12/, 'the gate Total is the one rewritten');
  assert.ok(!JSON.parse(out).leads.some(l => /sum to/.test(l.message)), 'out-of-scope Total must not be linted');
  const bodyScore = derive('scoped-score.md', GOOD.replace(/^\*\*jobs-score:\*\*.*\n/m, '').replace('**Rank method:**', '**jobs-score:** `98/12`\n\n**Rank method:**'));
  const res = run('lint', bodyScore, '--fix-total', '--gate', '--json');
  assert.ok(readFileSync(bodyScore, 'utf8').includes('**jobs-score:** `98/12`'), 'a jobs-score line outside the header block must stay');
  assert.equal(res.code, 1);
  assert.ok(/could not write the jobs-score line/.test(res.out));
}

// The template offers a single jobs-score value.
assert.ok(!/jobs-score:\*\*[^\n]*\|/.test(readFileSync(join(HERE, '..', 'assets', 'templates', 'JOBS.md'), 'utf8')), 'template jobs-score must be a single value');

// 0.10: owner-elicited rows, JOB-12 / JOB-13 catalog, Revisit by.
{
  const lj = (f, ...x) => JSON.parse(run('lint', f, '--json', ...x).out);
  // An owner-interview record is a clean hypothesis: elicited rows are known statuses, and nothing leads.
  const el = lj(join(FX, 'JOBS.elicited.md'));
  assert.equal(el.leads.length, 0, `elicited hypothesis fixture must be clean: ${JSON.stringify(el.leads)}`);
  // An elicited row never claims observed or measured.
  const elObs = lj(join(FX, 'JOBS.elicited-observed.md'));
  assert.ok(elObs.leads.some(l => l.rule === 'JOB-03' && l.where === 'E1' && /counts as reported, never observed/.test(l.message)), `elicited + observed must lead: ${JSON.stringify(elObs.leads)}`);
  // An evidenced record whose only evidence is elicited leads.
  const elEv = lj(join(FX, 'JOBS.elicited-evidenced.md'));
  assert.ok(elEv.leads.some(l => l.rule === 'JOB-03' && /only evidence is elicited/.test(l.message)), `evidenced-by-elicited must lead: ${JSON.stringify(elEv.leads)}`);
  assert.ok(!elEv.leads.some(l => /sum to/.test(l.message)), 'evidenced fixture total must be consistent so only the elicited lead fires');
  // Positive control: one observed row from a real source lifts the evidenced-alone lead.
  const withObserved = derive('el-with-observed.md', readFileSync(join(FX, 'JOBS.elicited-evidenced.md'), 'utf8').replace('| E3 | owner interview | owner interview Q7 | owner | If clients send receipts on time without a reminder, this is not the problem. | elicited (owner) |', '| E3 | interview P1 | 00:06:10 | freelance bookkeeper | > "I chase the same three clients for receipts every month." | observed |'));
  assert.ok(!lj(withObserved).leads.some(l => /only evidence is elicited/.test(l.message)), 'an observed row beside elicited rows is not "elicited alone"');

  // Revisit by: missing, malformed, and impossible dates lead; a valid date does not.
  assert.ok(!good.leads.some(l => l.where === 'Revisit'), `good fixture carries Revisit lines: ${JSON.stringify(good.leads)}`);
  const GOODSRC = readFileSync(join(FX, 'JOBS.good.md'), 'utf8');
  const noRevisit = lj(derive('no-revisit.md', GOODSRC.replace(/^Revisit by:.*\n/m, '')));
  assert.ok(noRevisit.leads.some(l => l.rule === 'JOB-03' && l.where === 'Revisit' && /No "Revisit by/.test(l.message)), `missing Revisit by must lead: ${JSON.stringify(noRevisit.leads)}`);
  for (const [name, v] of [['words', 'next month'], ['slashes', '2027/03/01'], ['impossible', '2027-02-30'], ['empty', '']]) {
    const badRev = lj(derive(`revisit-${name}.md`, GOODSRC.replace(/^Revisit by:.*$/m, `Revisit by: ${v}`)));
    assert.ok(badRev.leads.some(l => l.rule === 'JOB-03' && l.where === 'Revisit' && /must be an ISO date/.test(l.message)), `${name}: "${v}" must lead: ${JSON.stringify(badRev.leads)}`);
  }
  const noWhen = lj(derive('no-when.md', GOODSRC.replace(/^Revisit when:\n(- .*\n)+/m, '')));
  assert.ok(noWhen.leads.some(l => l.where === 'Revisit' && /Revisit when/.test(l.message)), `missing Revisit when must lead: ${JSON.stringify(noWhen.leads)}`);
  // A Revisit line in the body is not the header's.
  const bodyRevisit = lj(derive('body-revisit.md', GOODSRC.replace(/^Revisit by:.*\n/m, '') + '\nRevisit by: 2027-03-01\n'));
  assert.ok(bodyRevisit.leads.some(l => l.where === 'Revisit' && /No "Revisit by/.test(l.message)), 'a Revisit by line outside the header block must not count');

  // The template itself carries the exact formats.
  const tpl = readFileSync(join(HERE, '..', 'assets', 'templates', 'JOBS.md'), 'utf8');
  assert.match(tpl, /^Revisit by: YYYY-MM-DD$/m);
  assert.match(tpl, /^Revisit when:$/m);
  assert.ok(tpl.includes('elicited (owner)'));

  // JOB-12 is a review rule (the built surface is not in JOBS.md) and JOB-13 is critique-only: both must be taught, and
  // neither may be emitted by the helper.
  const guidance = JSON.parse(readFileSync(join(HERE, '..', 'assets', 'rules', 'guidance.json'), 'utf8'));
  const byId = new Map(guidance.rules.map(r => [r.id, r]));
  assert.equal(byId.get('JOB-11').severity, 'S2');
  assert.equal(byId.get('JOB-12').severity, 'S2');
  assert.equal(byId.get('JOB-13').severity, 'S3');
  assert.equal(guidance.ruleCount, guidance.rules.length);
  const critiqueRef = readFileSync(join(HERE, '..', 'references', 'critique.md'), 'utf8');
  const jobsRef = readFileSync(join(HERE, '..', 'references', 'jobs.md'), 'utf8');
  const workflowRef = readFileSync(join(HERE, '..', 'references', 'workflow.md'), 'utf8');
  for (const id of ['JOB-12', 'JOB-13']) assert.ok(critiqueRef.includes(`\`${id}\``) && jobsRef.includes(`\`${id}\``), `${id} must be taught in critique.md and jobs.md`);
  assert.ok(workflowRef.includes('`JOB-12`') && workflowRef.includes('`JOB-13`'), 'workflow.md must route JOB-12 (compose, critique) and JOB-13');
  const everyLead = [good, bad, el, elObs, elEv, noRevisit].flatMap(r => r.leads.map(l => l.rule));
  assert.ok(!everyLead.includes('JOB-12') && !everyLead.includes('JOB-13'), 'the helper must not emit the review-only rules');

  // No "optional" wording survives for the jobs stage.
  for (const f of ['SKILL.md', 'README.md', 'references/jobs.md', 'skills/jobs/SKILL.md', 'assets/templates/FRAME.md', 'assets/templates/DESIGN.md']) {
    const t = readFileSync(join(HERE, '..', f), 'utf8');
    assert.ok(!/optional `?jobs|jobs`? \(optional\)|Optional\. Turn evidence|outside the minimum chain|skips `jobs`|Their absence is not a defect/.test(t), `${f} still calls jobs optional`);
  }
}

rmSync(work, { recursive: true, force: true });
console.log('jobs.test.mjs: all assertions passed');
