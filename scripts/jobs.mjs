#!/usr/bin/env node
/**
 * jobs.mjs - the job record helper.
 *
 *   jobs score <responses.csv> [--min-n N] [--json]
 *   jobs lint  <JOBS.md> [--sources <dir>] [--json] [--gate] [--fix-total]
 *
 * score computes opportunity from survey responses, and only from them.
 * Why: a model asked to "estimate importance and satisfaction" from interviews
 * produces confident decimals with no denominator, and those decimals then rank
 * the roadmap. A number with no n is a guess in a lab coat. So the helper refuses
 * to run without response rows, refuses rows flagged synthetic (JOB-05), and
 * prints n beside every score (JOB-06).
 *
 * lint reads JOBS.md and returns reviewer leads, never verdicts: solution nouns in
 * job statements (JOB-01), adjectives in outcomes (JOB-02), uncited claims
 * (JOB-03), quotes without locators (JOB-04), synthetic rows cited as support
 * (JOB-05), a job with no Wrong if line (JOB-11), an owner-elicited row that claims
 * observed or measured status or carries an evidenced record alone (JOB-03), a
 * missing or malformed Revisit by line (JOB-03), and a jobs-gate total that does
 * not add up. JOB-12 (hypotheses never add facts) and JOB-13 (surface reviewed
 * without a record) are about the built surface, not JOBS.md, so critique checks
 * them and this helper cannot. With --sources, every
 * quoted ledger row must appear verbatim (whitespace and quote style aside) in a
 * file under that directory, or it is an S1 lead (JOB-04).
 *
 * Exit codes: 0 ran; 1 lint found S1 leads, or --fix-total could not write, with --gate; 2 refused or unreadable.
 * Zero dependencies. Node >= 20.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const SEVERITY = {
  'JOB-01': 'S3', 'JOB-02': 'S3', 'JOB-03': 'S3', 'JOB-04': 'S1',
  'JOB-05': 'S1', 'JOB-06': 'S3', 'JOB-07': 'S3', 'JOB-08': 'S3',
  'JOB-09': 'S3', 'JOB-10': 'S3', 'JOB-11': 'S2', 'JOB-12': 'S2', 'JOB-13': 'S3'
};
const LENS_STAGES = ['define', 'locate', 'prepare', 'confirm', 'execute', 'monitor', 'modify', 'conclude'];

// When installed inside the skill, rule severities come from the manifests and an
// undeclared rule is a build error, as in lint-contract.mjs. Standalone, the table
// above stands in and the output says so.
let catalog = null;
try {
  const lib = await import('./lib/rules.mjs');
  catalog = await lib.loadRuleCatalog();
} catch { catalog = null; }

function severity(rule) {
  if (catalog) {
    if (!catalog.byId.get(rule)) throw new Error(`Checker emitted undeclared rule ${rule}.`);
    return catalog.byId.get(rule).severity;
  }
  return SEVERITY[rule];
}

const args = process.argv.slice(2);
const USAGE = 'Usage: node jobs.mjs score <responses.csv> [--min-n N] [--json]\n       node jobs.mjs lint <JOBS.md> [--sources <dir>] [--json] [--gate] [--fix-total]';
if (!args.length || args.includes('--help') || args.includes('-h')) {
  console.log(`${USAGE}\n\nscore: responses.csv has a header row with respondent, outcome, importance,\nsatisfaction, and optional synthetic. Ratings are integers 1 to 5. Importance\nand satisfaction are the share of 4 and 5 ratings scaled to 0..10.\nOpportunity = importance + max(importance - satisfaction, 0).\n\nlint: returns leads for the author to resolve. Leads are not verdicts.\n--fix-total rewrites the jobs-gate Total and the jobs-score line to the sum of\nthe six gate scores, in place, before linting. Each gate score must be a literal\n0, 1 or 2 and the record must hold one gate section; otherwise nothing is written\nand a JOB-03 lead says why. The file is written before --gate decides the exit\ncode, so --gate can exit 1 with the file already rewritten.`);
  process.exit(args.length ? 0 : 2);
}
const json = args.includes('--json');
const gate = args.includes('--gate');
const fixTotal = args.includes('--fix-total');
const minNIdx = args.indexOf('--min-n');
const minN = minNIdx >= 0 ? Number(args[minNIdx + 1]) : 30;
const srcIdx = args.indexOf('--sources');
const sourcesDir = srcIdx >= 0 ? args[srcIdx + 1] : null;
const valued = new Set([minNIdx, srcIdx].filter(i => i >= 0).map(i => i + 1));
const positional = args.filter((a, i) => !a.startsWith('--') && !valued.has(i));
const [sub, target] = positional;
if (!['score', 'lint'].includes(sub) || !target) { console.error(USAGE); process.exit(2); }

let text;
try { text = await readFile(target, 'utf8'); }
catch (error) { console.error(`considered jobs: cannot read ${target}: ${error.message}`); process.exit(2); }


/* ---------- score ---------- */

function parseCsv(src) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(v => v.trim() !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some(v => v.trim() !== '')) rows.push(row);
  return rows;
}

function refuse(message) {
  if (json) console.log(JSON.stringify({ utility: 'jobs score', status: 'refused', message }, null, 2));
  else console.error(`considered jobs score: refused. ${message}`);
  process.exit(2);
}

function score(src) {
  const rows = parseCsv(src);
  if (rows.length < 2) refuse('No response rows. Opportunity scores come from survey responses only (JOB-06); rank by evidence and label it rank: estimate.');
  const header = rows[0].map(h => h.trim().toLowerCase());
  const col = name => header.indexOf(name);
  for (const need of ['respondent', 'outcome', 'importance', 'satisfaction']) {
    if (col(need) < 0) refuse(`Missing column "${need}". Header must include respondent, outcome, importance, satisfaction.`);
  }
  const synCol = col('synthetic');
  const by = new Map();
  const respondents = new Set();
  let line = 1;
  for (const r of rows.slice(1)) {
    line++;
    if (synCol >= 0 && /^(true|yes|1)$/i.test((r[synCol] || '').trim())) {
      refuse(`Row ${line} is flagged synthetic. Synthetic responses never count (JOB-05). Remove them and rerun.`);
    }
    const id = (r[col('outcome')] || '').trim();
    const imp = Number(r[col('importance')]);
    const sat = Number(r[col('satisfaction')]);
    if (!id) refuse(`Row ${line} has no outcome id.`);
    for (const [k, v] of [['importance', imp], ['satisfaction', sat]]) {
      if (!Number.isInteger(v) || v < 1 || v > 5) refuse(`Row ${line} ${k} must be an integer 1 to 5, got "${r[col(k)]}".`);
    }
    respondents.add((r[col('respondent')] || '').trim());
    if (!by.has(id)) by.set(id, { n: 0, impTop: 0, satTop: 0 });
    const o = by.get(id);
    o.n++; if (imp >= 4) o.impTop++; if (sat >= 4) o.satTop++;
  }
  const round = x => Math.round(x * 10) / 10;
  const outcomes = [...by.entries()].map(([id, o]) => {
    const importance = round(10 * o.impTop / o.n);
    const satisfaction = round(10 * o.satTop / o.n);
    const opportunity = round(importance + Math.max(importance - satisfaction, 0));
    const reading = satisfaction > importance ? 'overserved'
      : opportunity > 15 ? 'severely underserved'
      : opportunity > 10 ? 'underserved' : 'served';
    return { id, n: o.n, importance, satisfaction, opportunity, reading, lowN: o.n < minN };
  }).sort((a, b) => b.opportunity - a.opportunity || a.id.localeCompare(b.id, 'en', { numeric: true }));

  const output = {
    utility: 'jobs score',
    status: 'computed',
    source: target,
    respondents: respondents.size,
    minN,
    formula: 'opportunity = importance + max(importance - satisfaction, 0); importance and satisfaction = share of 4-5 ratings x 10',
    readingNote: 'Readings are conventional aids, not gates.',
    outcomes
  };
  if (json) { console.log(JSON.stringify(output, null, 2)); return; }
  console.log(`considered jobs score: ${respondents.size} respondents, ${outcomes.length} outcomes (source ${target})`);
  console.log('ID       n   Imp   Sat   Opp   Reading');
  for (const o of outcomes) {
    console.log(`${o.id.padEnd(7)} ${String(o.n).padStart(3)}  ${o.importance.toFixed(1).padStart(4)}  ${o.satisfaction.toFixed(1).padStart(4)}  ${o.opportunity.toFixed(1).padStart(4)}   ${o.reading}${o.lowN ? `  (n < ${minN}: treat as directional)` : ''}`);
  }
  console.log('Record the source path and n in JOBS.md under Rank method.');
}

/* ---------- lint ---------- */

const SOLUTION_WORDS = ['app', 'dashboard', 'feature', 'platform', 'ai', 'portal', 'tool', 'software', 'button', 'screen', 'page'];
const VAGUE_VERBS = ['manage', 'handle', 'deal with', 'leverage', 'optimize', 'streamline', 'use', 'engage with', 'experience', 'utilize'];
const ADJECTIVES = ['easy', 'easily', 'fast', 'quick', 'quickly', 'intuitive', 'seamless', 'seamlessly', 'simple', 'simply', 'effortless', 'user-friendly', 'better'];

function sections(md) {
  const out = new Map();
  let name = '_';
  for (const l of md.split('\n')) {
    const h = /^##\s+(.+?)\s*$/.exec(l);
    if (h) { name = h[1].replace(/\s*\(.*\)$/, '').toLowerCase(); if (!out.has(name)) out.set(name, []); continue; }
    if (!out.has(name)) out.set(name, []);
    out.get(name).push(l);
  }
  return out;
}

function tableRows(lines) {
  const rows = lines.filter(l => /^\|/.test(l.trim())).map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
  if (rows.length < 2) return { header: [], rows: [] };
  const header = rows[0].map(h => h.toLowerCase());
  return { header, rows: rows.slice(2).filter(r => r.some(c => c && c !== '`<>`')) };
}

const has = (text, word) => new RegExp(`(^|[^a-z])${word.replace(/[-]/g, '\\-')}([^a-z]|$)`, 'i').test(text);

// Quotation marks of any kind compare equal: a faithful quote may render a source's inner "Pending." as 'Pending.'. Words still compare verbatim.
const norm = t => t.replace(/["'\u201C\u201D\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();

const QUOTE_RE = /["\u201C\u201D]/;

// The outermost quoted span of a cell: first opening mark to last closing mark. Inner marks stay inside the span.
function outerQuotedSpan(cell) {
  const open = cell.search(/["\u201C]/);
  if (open < 0) return null;
  let close = -1;
  for (let i = cell.length - 1; i > open; i--) if (/["\u201D]/.test(cell[i])) { close = i; break; }
  return close < 0 ? null : cell.slice(open + 1, close);
}

// A quoted voice: a span of 4 or more words, a span with a first-person pronoun, or a "Name:" speaker prefix.
// A quoted UI label or term (1 to 3 words, no pronoun) is not a voice. Single quotes count when they are not apostrophes.
const SPAN_RES = [
  /["\u201C]([^"\u201C\u201D]*)["\u201D]/gu,
  /(?<![\p{L}\p{N}])['\u2018]((?:[^'\u2018\u2019]|(?<=\p{L})['\u2019](?=\p{L}))+)['\u2019](?![\p{L}\p{N}])/gu
];
function hasQuotedVoice(cell) {
  for (const re of SPAN_RES) {
    for (const m of cell.matchAll(re)) {
      const inner = m[1].trim();
      if (!inner) continue;
      const before = cell.slice(0, m.index);
      if (inner.split(/\s+/).length >= 4 || /\b(?:I|I['\u2019]m|I['\u2019]ve|my|me|we|our)\b/i.test(inner) || /(?:^|[\s>])\p{Lu}[\p{L}\p{N}_-]*:\s*$/u.test(before)) return true;
    }
  }
  return false;
}

// Gate section, Total line and jobs-score line, each read only where it belongs.
const TOTAL_RE = /^([ \t]*\*\*Total:\*\*[ \t]*`?)([^`\/\n]*?)(`?[ \t]*\/[ \t]*12)/;
const JOBS_SCORE_RE = /^([ \t]*(?:[-*][ \t]+)?(?:\*\*jobs-score:\*\*|jobs-score:)[ \t]*`?)([^`\/\n]*?)([ \t]*\/[ \t]*12)/;
function gateModel(md) {
  const lines = md.split('\n');
  const heads = [];
  lines.forEach((l, i) => {
    const h = /^##\s+(.+?)\s*$/.exec(l);
    if (h) heads.push({ i, name: h[1].replace(/\s*\(.*\)$/, '').toLowerCase() });
  });
  const headerEnd = heads.length ? heads[0].i : lines.length;
  const spans = heads.map((h, k) => ({ ...h, end: k + 1 < heads.length ? heads[k + 1].i : lines.length })).filter(h => h.name === 'jobs gate');
  const table = tableRows(spans.flatMap(sp => lines.slice(sp.i + 1, sp.end)));
  const iScore = table.header.indexOf('score');
  const rows = table.rows.filter(r => /^JG\d$/.test(r[0])).map(r => ({ id: r[0], cell: (r[iScore] || '').trim() }));
  const valid = rows.every(r => /^[012]$/.test(r.cell));
  const sum = rows.length === 6 && valid ? rows.reduce((a, r) => a + Number(r.cell), 0) : null;
  const find = (re, from, to) => {
    for (let i = from; i < to; i++) { const m = re.exec(lines[i]); if (m) return { i, m }; }
    return null;
  };
  const total = spans.length === 1 ? find(TOTAL_RE, spans[0].i + 1, spans[0].end) : null;
  const jobsScore = find(JOBS_SCORE_RE, 0, headerEnd);
  return { lines, spans, rows, valid, sum, total, jobsScore };
}

async function readSources(dir) {
  const out = [];
  const walk = async d => {
    for (const e of await readdir(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else if (/\.(txt|md|vtt|srt|csv|json)$/i.test(e.name)) out.push(norm(await readFile(p, 'utf8')));
    }
  };
  await walk(dir);
  return out.join('\n');
}

async function lint(md, fixFailures = []) {
  let corpus = null;
  if (sourcesDir) {
    try { corpus = await readSources(sourcesDir); }
    catch (error) { console.error(`considered jobs lint: cannot read sources ${sourcesDir}: ${error.message}`); process.exit(2); }
  }
  const leads = [];
  const add = (rule, where, message) => leads.push({ rule, severity: severity(rule), confidence: 'lead', where, message });
  const sec = sections(md);
  for (const f of fixFailures) add('JOB-03', 'Jobs gate', f);

  // Evidence ledger: statuses, locators, synthetic ids.
  const ledger = tableRows(sec.get('evidence ledger') || []);
  const synthetic = new Set();
  const known = new Set();
  const elicited = new Set();
  const iStatus = ledger.header.indexOf('status');
  const iLoc = ledger.header.indexOf('locator');
  const iText = ledger.header.findIndex(h => h.startsWith('verbatim'));
  for (const r of ledger.rows) {
    const id = r[0];
    if (!/^E\d+$/.test(id)) continue;
    const status = (r[iStatus] || '').replace(/`/g, '').toLowerCase();
    if (!status.trim()) continue;
    known.add(id);
    if (status === 'synthetic') synthetic.add(id);
    if (status.includes('elicited')) {
      elicited.add(id);
      if (/observed|measured/.test(status)) add('JOB-03', id, 'Owner-elicited row claims observed or measured status. An owner answer counts as reported, never observed.');
    }
    const quoted = QUOTE_RE.test(r[iText] || '') && !/paraphrase/i.test(status);
    if (quoted && !(r[iLoc] || '').replace(/[`<>]/g, '').trim()) add('JOB-04', id, 'Quoted evidence has no locator. Add timestamp, ticket id, or line, or label it paraphrase.');
    if (corpus !== null && status === 'observed' && !quoted) {
      const rowText = r.join(' ').toLowerCase();
      const isRecorded = /\b(event|query|log|recording)\b/.test(rowText);
      if (!isRecorded) leads.push({ rule: 'JOB-04', severity: 'S3', confidence: 'lead', where: id, message: 'Observed row has no quoted span. Add the verbatim words or change the status.' });
    }
    if (status.includes('estimate') && hasQuotedVoice(r[iText] || '')) add('JOB-04', id, 'Estimate row carries a quoted voice. State the reading in plain prose; an invented quote is fabricated whatever its label.');
    if (/^\s*>?\s*(""|\u201C\u201D)\s*$/.test(r[iText] || '')) {
      const claimed = ['observed', 'measured', 'reported'].find(c => status.includes(c));
      if (claimed) add('JOB-04', id, `Unfilled row claims ${claimed} evidence. Fill it from a source or delete it.`);
      else add('JOB-03', id, 'Unfilled template row. Fill it from a source or delete it.');
    }
    if (quoted && corpus !== null && status !== 'synthetic') {
      const span = outerQuotedSpan(r[iText] || '');
      if (span !== null && !corpus.includes(norm(span))) add('JOB-04', id, 'Quote not found verbatim in the supplied sources. Restore the exact words, label it paraphrase, or delete it.');
    }
    if (!['observed', 'reported', 'measured', 'estimate', 'synthetic', 'paraphrase', 'elicited'].some(s => status.includes(s))) add('JOB-03', id, `Unknown evidence status "${status}".`);
  }
  if (!known.size) add('JOB-03', 'Evidence ledger', 'No evidence rows. Write the ledger before the map.');

  // Main job statement.
  for (const [name, lines] of sec) {
    if (!name.startsWith('main job') && !name.startsWith('related job')) continue;
    const st = lines.find(l => /^\*\*Statement:\*\*/.test(l));
    const s = st ? st.replace(/^\*\*Statement:\*\*/, '').replace(/`/g, '').trim() : '';
    if (!s || /^<.*>$/.test(s)) continue;
    const filled = re => lines.filter(l => re.test(l.trim())).filter(l => { const t = l.trim().replace(re, '').replace(/`/g, '').trim(); return t && !/^<.*>$/.test(t); }).length;
    if (filled(/^(\*\*)?Wrong if:(\*\*)?/i) < filled(/^\*\*Statement:\*\*/)) add('JOB-11', name === 'main job' ? 'Main job' : name, 'Job has no "Wrong if:" line. Name the observation that would show this is not the job being hired; a job with no falsifier is a slogan.');
    for (const w of SOLUTION_WORDS) if (has(s, w)) add('JOB-01', 'Main job', `Statement names a solution ("${w}"). Restate the progress sought.`);
    for (const w of VAGUE_VERBS) if (has(s, w)) add('JOB-01', 'Main job', `Statement uses a vague verb ("${w}"). Name the observable action.`);
  }

  // Outcomes, forces, alternatives: citations and grammar.
  const cite = (secName, idPrefix, checkGrammar) => {
    for (const [name, lines] of sec) {
      if (name !== secName) continue;
      const t = tableRows(lines);
      const iEv = t.header.indexOf('evidence');
      const iSt = t.header.indexOf('status');
      const iStmt = t.header.findIndex(h => ['outcome', 'statement', 'alternative'].includes(h));
      for (const r of t.rows) {
        const id = r[0];
        if (!new RegExp(`^${idPrefix}\\d+$`).test(id)) continue;
        const stmt = r[iStmt] || '';
        if (!stmt.trim()) continue;
        const ev = (r[iEv] || '').match(/E\d+/g) || [];
        const status = (iSt >= 0 ? (r[iSt] || '') : r.join(' ')).toLowerCase();
        const real = ev.filter(e => !synthetic.has(e));
        for (const e of ev) {
          if (synthetic.has(e)) add('JOB-05', id, `Cites synthetic evidence ${e} as support.`);
          else if (!known.has(e)) add('JOB-03', id, `Cites ${e}, which is not in the evidence ledger.`);
        }
        if (!real.length && !status.includes('estimate')) add('JOB-03', id, 'No supporting evidence and not labeled estimate.');
        if (checkGrammar) {
          if (!/^(minimize|increase)\b/i.test(stmt.trim())) add('JOB-02', id, 'Outcome does not start with a direction (minimize or increase).');
          for (const w of ADJECTIVES) if (has(stmt, w)) add('JOB-02', id, `Outcome uses an adjective ("${w}"). Name the metric.`);
        }
      }
    }
  };
  cite('outcomes', 'O', true);
  cite('forces', 'F', false);
  cite('alternatives', 'C', false);

  // Detect record state.
  const recordMatch = md.match(/\*\*Record:\*\*\s*(hypothesis|evidenced)/i);
  const isHypothesis = recordMatch ? recordMatch[1].toLowerCase() === 'hypothesis' : false;

  // Rank column: numbers need a computed source.
  const rankMethod = (md.match(/\*\*Rank method:\*\*(.*)/) || [])[1] || '';
  const outcomeRows = tableRows(sec.get('outcomes') || []);
  const iRank = outcomeRows.header.indexOf('rank');
  const numericRank = outcomeRows.rows.some(r => /\d+\.\d/.test(r[iRank] || ''));
  if (numericRank && !/jobs score/.test(rankMethod)) add('JOB-06', 'Outcomes', 'Decimal opportunity values present but Rank method does not cite a jobs score run with n.');

  // Jobs gate: one section, literal 0/1/2 scores, Total and jobs-score equal to the sum.
  const g = gateModel(md);
  if (g.spans.length > 1) add('JOB-03', 'Jobs gate', `JOBS.md contains ${g.spans.length} gate sections; keep one.`);
  for (const r of g.rows) {
    if (!/^[012]$/.test(r.cell)) add('JOB-03', r.id, `${r.id} score must be 0, 1 or 2 (found ${r.cell ? `"${r.cell}"` : 'a blank cell'}).`);
  }
  if (g.sum !== null && g.spans.length === 1) {
    const stated = m => (m ? m.m[2].trim() : '');
    const total = stated(g.total);
    if (/^\d+$/.test(total) && Number(total) !== g.sum) add('JOB-03', 'Jobs gate', `Dimension scores sum to ${g.sum} but Total says ${total}.`);
    const js = stated(g.jobsScore);
    if (/^\d+$/.test(js) && Number(js) !== g.sum) add('JOB-03', 'Jobs gate', `Dimension scores sum to ${g.sum} but jobs-score says ${js}.`);
  }

  // Record-state leads.
  if (!isHypothesis && recordMatch) {
    const rowStatuses = ledger.rows.filter(r => /^E\d+$/.test(r[0])).map(r => (r[iStatus] || '').replace(/`/g, '').toLowerCase());
    if (elicited.size && !rowStatuses.some(st => /observed|measured/.test(st) && !st.includes('elicited'))) add('JOB-03', 'Record', 'Record is evidenced but its only evidence is elicited (owner) rows. Owner answers never reach the evidenced threshold alone; switch to hypothesis.');
    // evidenced with gate sum < 6 (single check, no user-accepted exemption).
    if (g.sum !== null && g.sum < 6) add('JOB-03', 'Jobs gate', `Record is evidenced but gate sum is ${g.sum}/12 (below 6). Switch to hypothesis.`);
  }
  if (isHypothesis) {
    // hypothesis job with confidence ≠ assumed.
    const mainJobLines = sec.get('main job') || [];
    const confLine = mainJobLines.find(l => /^\*\*Confidence:\*\*/.test(l));
    if (confLine && !/assumed/i.test(confLine)) add('JOB-03', 'Main job', 'Hypothesis record: job confidence must be assumed.');
    const isAssumed = confLine && /assumed/i.test(confLine);
    // RQ# with no valid gap type.
    const rqSection = sec.get('validation questions');
    const rqRows = rqSection ? tableRows(rqSection) : { header: [], rows: [] };
    const validGapTypes = ['desk', 'interview', 'probe', 'task'];
    const iGapType = rqRows.header.indexOf('gap type');
    if (iGapType >= 0) {
      for (const r of rqRows.rows) {
        if (!/^RQ\d+$/.test(r[0])) continue;
        const gt = (r[iGapType] || '').replace(/`/g, '').trim().toLowerCase();
        if (!validGapTypes.includes(gt)) add('JOB-03', r[0], `Gap type "${gt || '(empty)'}" is not one of: desk, interview, probe, task.`);
      }
    }
    // Lead if a hypothesis job lacks an RQ#.
    if (isAssumed && !rqRows.rows.some(r => /^RQ\d+$/.test(r[0]))) {
      add('JOB-03', 'Main job', 'Hypothesis job with confidence: assumed has no RQ# validation questions.');
    }
    // Lead if any observed/measured row lacks a locator (skip when generic check already fired).
    const genericLocatorLeadIds = new Set(leads.filter(l => l.rule === 'JOB-04' && /no locator/i.test(l.message)).map(l => l.where));
    for (const r of ledger.rows) {
      const id = r[0];
      if (!/^E\d+$/.test(id)) continue;
      if (genericLocatorLeadIds.has(id)) continue;
      const status = (r[iStatus] || '').replace(/`/g, '').toLowerCase();
      if ((status === 'observed' || status === 'measured') && !(r[iLoc] || '').replace(/[`<>]/g, '').trim()) {
        add('JOB-04', id, 'Hypothesis record: observed/measured row has no source locator.');
      }
    }
  }

  // Revisit: a dated shelf life and its triggers.
  const headerBlock = md.split('\n').slice(0, (() => { const i = md.split('\n').findIndex(l => /^##\s/.test(l)); return i < 0 ? md.split('\n').length : i; })());
  const by = headerBlock.find(l => /^Revisit by:/.test(l));
  if (!by) add('JOB-03', 'Revisit', 'No "Revisit by: YYYY-MM-DD" line in the header block. A job record is a dated claim.');
  else {
    const v = by.replace(/^Revisit by:/, '').trim();
    const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    const valid = d && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
    if (!valid) add('JOB-03', 'Revisit', `"Revisit by:" must be an ISO date, YYYY-MM-DD (found "${v || 'nothing'}").`);
  }
  if (!headerBlock.some(l => /^Revisit when:/.test(l))) add('JOB-03', 'Revisit', 'No "Revisit when:" list in the header block.');

  // JOB-08 leak — ids and lens stage names used as labels in a section explicitly marked as copy.
  for (const [name, lines] of sec) {
    if (!/\bcopy\b/i.test(name)) continue;
    const block = lines.join('\n');
    const idHits = block.match(/\b[EOJ]\d+\b/g);
    if (idHits) add('JOB-08', name, `Copy section contains job-record ids: ${[...new Set(idHits)].join(', ')}.`);
    for (const stage of LENS_STAGES) {
      // Only match when used as a label: a heading, a whole table cell, or quoted/backticked.
      const stageRe = new RegExp(`(^#+\\s+${stage}\\s*$|^\\|\\s*${stage}\\s*\\||\`\\b${stage}\\b\`|"` + stage + `")`, 'gmi');
      if (stageRe.test(block)) add('JOB-08', name, `Copy section contains a lens stage name used as a label ("${stage}").`);
    }
  }

  const counts = leads.reduce((m, l) => (m[l.severity] = (m[l.severity] || 0) + 1, m), {});
  const output = { utility: 'jobs lint', source: target, sourcesChecked: sourcesDir || 'none', catalog: catalog ? 'manifests' : 'embedded (standalone)', verdict: 'none: leads only', counts, leads };
  if (json) console.log(JSON.stringify(output, null, 2));
  else {
    console.log(`considered jobs lint: ${leads.length} lead(s) in ${target}${catalog ? '' : ' [standalone severities]'}`);
    for (const l of leads) console.log(`  ${l.severity} ${l.rule} ${l.where}: ${l.message}`);
    console.log('Leads are for the author to resolve. They are not a review verdict.');
  }
  process.exit(gate && (counts.S1 || fixFailures.length) ? 1 : 0);
}

/* ---------- dispatch (after declarations) ---------- */

// The model never does the arithmetic: --fix-total writes the gate sum into the record.
// It writes only when the gate is unambiguous, and says which line it could not write.
function fixGateTotal(md) {
  const g = gateModel(md);
  const refuse = why => ({ md, failures: [`--fix-total wrote nothing: ${why}`] });
  if (g.spans.length !== 1) return refuse(g.spans.length ? `JOBS.md contains ${g.spans.length} gate sections; keep one.` : 'no Jobs gate section.');
  if (g.rows.length !== 6) return refuse(`the Jobs gate has ${g.rows.length} JG rows, expected 6.`);
  if (!g.valid) return refuse('every gate score must be a literal 0, 1 or 2.');
  const failures = [];
  const lines = g.lines.slice();
  for (const [name, hit, re, where] of [
    ['Total', g.total, TOTAL_RE, 'the Jobs gate section'],
    ['jobs-score', g.jobsScore, JOBS_SCORE_RE, 'the header block']
  ]) {
    if (!hit) failures.push(`--fix-total could not write the ${name} line: none found in ${where}.`);
    else lines[hit.i] = lines[hit.i].replace(re, `$1${g.sum}$3`);
  }
  return { md: lines.join('\n'), failures };
}
if (sub === 'score') score(text);
else {
  let md = text;
  let fixFailures = [];
  if (fixTotal) {
    const fixed = fixGateTotal(text);
    md = fixed.md;
    fixFailures = fixed.failures;
    if (md !== text) await writeFile(target, md);
  }
  await lint(md, fixFailures);
}
