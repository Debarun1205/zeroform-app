// Typed rule schema for AI command parsing (docs/AI_LAYER_SPEC.md). Hand-written validator, no dependencies.
// AI output is UNTRUSTED: every field is checked here; unknown fields are dropped; unknown rule types are rejected.
const int = (min, max) => v => {
  const n = typeof v === 'string' && /^-?\d+$/.test(v.trim()) ? +v : v;
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
};
const oneOf = (...a) => v => (typeof v === 'string' && a.includes(v.trim().toLowerCase()) ? v.trim().toLowerCase() : undefined);
const roll = v => { if (typeof v !== 'string') return; const r = v.trim().toUpperCase(); return /^[A-Z]{2,5}-\d{1,5}$/.test(r) ? r : undefined; };
const person = v => { if (typeof v !== 'string') return; const s = v.trim(); return /^[\p{L}][\p{L}'.-]{0,39}$/u.test(s) ? s : undefined; };
const dayList = v => {
  if (!Array.isArray(v) || v.length < 1 || v.length > 5) return;
  const d = v.map(int(0, 4));
  return d.every(x => x !== undefined) ? [...new Set(d)].sort() : undefined;
};

// module -> ruleType -> { doc, params:{key:validator} }
const RULES = {
  cbcs: {
    target_credits: { doc: 'total credits wanted {"credits": 1-40}', params: { credits: int(1, 40) } },
    avoid_hour: { doc: 'no lab may start at this hour {"hour": 0-23, 24h clock}', params: { hour: int(0, 23) } },
    free: { doc: 'keep a day (or half day) free {"day": 0-4 where 0=Mon, "part": "all"|"am"|"pm"}', params: { day: int(0, 4), part: oneOf('all', 'am', 'pm') } },
    solve: { doc: 'just (re)build the plan, no new constraint {}', params: {} },
  },
  teams: {
    team_size: { doc: 'students per team {"size": 2-12}', params: { size: int(2, 12) } },
    min_attr: { doc: 'minimum number of female students per team {"attr": "female", "count": 0-6}', params: { attr: oneOf('female'), count: int(0, 6) } },
    clear_teams: { doc: 'empty all teams and move every student to the unassigned tray {}', params: {} },
    unassign_member: { doc: 'remove one student from their team back to the unassigned tray {"roll": 1-99999}', params: { roll: int(1, 99999) } },
    remove_member: { doc: 'delete one student from the roster {"roll": 1-99999}', params: { roll: int(1, 99999) } },
    solve: { doc: 'just (re)form the teams, no new constraint {}', params: {} },
  },
  exam: {
    pin: { doc: 'seat one candidate on a ground-floor front row {"roll": "PSD-1"}', params: { roll } },
    solve: { doc: 'just (re)build the seating, no new constraint {}', params: {} },
  },
  tch: {
    window: { doc: 'working hours window {"from": 0-23, "to": 1-24, 24h clock, from<to}', params: { from: int(0, 23), to: int(1, 24) } },
    max_consecutive: { doc: 'max lectures in a row {"n": 1-8}', params: { n: int(1, 8) } },
    only_days: { doc: 'a professor teaches only on these days {"prof": "PROFA", "days": [0-4 where 0=Mon]}', params: { prof: person, days: dayList } },
    solve: { doc: 'just (re)build the timetable, no new constraint {}', params: {} },
  },
};
const MAX_PROPOSALS = 8;
const DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

function cleanRule(module, p, ctx, where = 'rule') {
  const R = RULES[module];
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { error: `${where} must be an object` };
  const spec = typeof p.type === 'string' && Object.prototype.hasOwnProperty.call(R, p.type) ? R[p.type] : null;
  if (!spec) return { error: `${where}.type "${String(p.type).slice(0, 30)}" is not allowed for ${module}; allowed: ${Object.keys(R).join(', ')}` };
  const src = p.params && typeof p.params === 'object' && !Array.isArray(p.params) ? p.params : {};
  const params = {};
  for (const [k, fn] of Object.entries(spec.params)) {
    const v = fn(src[k]);
    if (v === undefined) return { error: `${where}.params.${k} is missing or invalid` };
    params[k] = v;
  }
  if (p.type === 'window' && params.from >= params.to) return { error: `${where}: "from" must be before "to"` };
  if (ctx) { // values the model could only know from the user's own text — anything else is invented
    if (p.type === 'pin' && ctx.rolls && !ctx.rolls.has(params.roll)) return { error: `${where}.params.roll is not a roll number from the user's text` };
    if (p.type === 'only_days' && ctx.profs && !ctx.profs.has(params.prof.toLowerCase())) return { error: `${where}.params.prof is not a professor named in the user's text` };
  }
  const conf = Number(p.confidence);
  return { rule: { type: p.type, params, hard: typeof p.hard === 'boolean' ? p.hard : true, confidence: Number.isFinite(conf) ? Math.min(1, Math.max(0, conf)) : 0.5 } };
}

function validateProposals(module, obj, ctx) {
  if (!RULES[module]) return { ok: false, errors: ['unknown module'] };
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, errors: ['reply must be a JSON object like {"proposals":[...]}'] };
  if (!Array.isArray(obj.proposals)) return { ok: false, errors: ['"proposals" must be an array (empty if nothing was understood)'] };
  if (obj.proposals.length > MAX_PROPOSALS) return { ok: false, errors: [`at most ${MAX_PROPOSALS} proposals`] };
  const errors = [], seen = new Set(), proposals = [];
  obj.proposals.forEach((p, i) => {
    const r = cleanRule(module, p, ctx, `proposals[${i}]`);
    if (r.error) return errors.push(r.error);
    const key = r.rule.type + JSON.stringify(r.rule.params);
    if (!seen.has(key)) { seen.add(key); proposals.push({ ...r.rule, plain: describe(r.rule) }); }
  });
  if (errors.length) return { ok: false, errors };
  return { ok: true, errors: [], value: { proposals, message: typeof obj.message === 'string' ? obj.message.slice(0, 200) : '' } };
}

// Human text is generated from the VALIDATED params (never from model prose), so what the chip says is what gets applied.
function describe({ type, params: p }) {
  switch (type) {
    case 'target_credits': return `Target ${p.credits} credits`;
    case 'avoid_hour': return `No labs at ${p.hour}:00`;
    case 'free': return `Keep ${DAYN[p.day]} ${p.part === 'all' ? 'free all day' : p.part === 'am' ? 'morning free' : 'afternoon free'}`;
    case 'team_size': return `Teams of ${p.size}`;
    case 'min_attr': return `At least ${p.count} female per team`;
    case 'clear_teams': return 'Empty all teams (move everyone to unassigned tray)';
    case 'unassign_member': return `Unassign roll #${p.roll} from their team`;
    case 'remove_member': return `Remove roll #${p.roll} from the roster`;
    case 'pin': return `Seat ${p.roll} on a ground-floor front row`;
    case 'window': return `Lectures only between ${p.from}:00 and ${p.to}:00`;
    case 'max_consecutive': return `At most ${p.n} consecutive lectures`;
    case 'only_days': return `Prof. ${p.prof} teaches only ${p.days.map(d => DAYN[d]).join(', ')}`;
    case 'solve': return 'Re-run the arrangement';
    default: return type;
  }
}

const EXAMPLES = {
  cbcs: ['Build a 20-credit timetable, avoid 8 AM labs, keep Friday afternoon free'],
  teams: ['Make teams of four with at least one girl each'],
  exam: ['Seat IT and ECE students alternately and put roll IT-042 on a ground floor front row'],
  tch: ['Schedule between 9 AM and 5 PM, no more than three consecutive lectures, Prof Sen only Monday and Tuesday'],
};

// ---- Document extraction schemas (POST /api/extract; CP-45, CP-49, CP-74) ----
const EXTRACT_ALLOWED_MIMES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain', 'text/csv']);
const MAX_EXTRACT_BYTES = 6 * 1024 * 1024;
const MAX_EXTRACT_ROWS = 200;
const str = (max, req = true) => v => {
  if (v === undefined || v === null) return req ? undefined : '';
  const s = String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
  return req && !s ? undefined : s;
};
const EXTRACT_SCHEMAS = {
  cbcs: {
    doc: '{"name": "course name", "credits": 1-40, "type": "core"|"elective"|"lab", "confidence": 0..1, "source": {"hint": "p.1"}}',
    clean(r) {
      const name = str(120, true)(r.name);
      if (!name) return { error: 'name is required' };
      const crRaw = r.credits === undefined || r.credits === null || r.credits === '' ? 3 : r.credits;
      const credits = int(1, 40)(crRaw);
      if (credits === undefined) return { error: 'credits must be an integer 1..40' };
      const type = r.type === undefined || r.type === null || r.type === '' ? 'core' : oneOf('core', 'elective', 'lab')(String(r.type));
      if (!type) return { error: 'type must be core, elective, or lab' };
      return { row: { name, credits, type } };
    },
  },
  teams: {
    doc: '{"roll": 1-99999 or "IT-042", "name": "student name", "gender": "M"|"F", "skill": "Frontend|Backend|ML|...", "confidence": 0..1, "source": {"hint": "row 1"}}',
    clean(r) {
      const name = str(80, true)(r.name);
      if (!name) return { error: 'name is required' };
      const rollNum = int(1, 99999)(r.roll);
      const rollStr = rollNum !== undefined ? rollNum : str(20, true)(r.roll);
      if (rollStr === undefined) return { error: 'roll is required' };
      const gRaw = r.gender === undefined || r.gender === null || r.gender === '' ? 'M' : String(r.gender).trim().charAt(0).toUpperCase();
      if (gRaw !== 'M' && gRaw !== 'F') return { error: 'gender must be M or F' };
      const skill = str(40, false)(r.skill) || 'General';
      return { row: { roll: rollStr, name, gender: gRaw, skill } };
    },
  },
  exam: {
    doc: '{"roll": "IT-042", "branch": "IT"|"ECE"|..., "confidence": 0..1, "source": {"hint": "p.1"}}',
    clean(r) {
      const rollRaw = str(20, true)(r.roll);
      if (!rollRaw) return { error: 'roll is required' };
      const rollVal = rollRaw.toUpperCase();
      const bIn = str(20, false)(r.branch);
      const branch = (bIn || (rollVal.includes('-') ? rollVal.split('-')[0] : 'GEN')).toUpperCase();
      return { row: { roll: rollVal, branch } };
    },
  },
  tch: {
    doc: '{"prof": "surname", "subject": "subject name", "hours": 1-20, "confidence": 0..1, "source": {"hint": "p.1"}}',
    clean(r) {
      const prof = str(60, true)(r.prof);
      if (!prof) return { error: 'prof is required' };
      const subject = str(80, true)(r.subject);
      if (!subject) return { error: 'subject is required' };
      const hRaw = r.hours === undefined || r.hours === null || r.hours === '' ? 2 : r.hours;
      const hours = int(1, 20)(hRaw);
      if (hours === undefined) return { error: 'hours must be an integer 1..20' };
      return { row: { prof, subject, hours } };
    },
  },
};

function validateExtractedRows(module, obj) {
  const spec = EXTRACT_SCHEMAS[module];
  if (!spec) return { ok: false, errors: ['unknown module'] };
  const list = Array.isArray(obj) ? obj : (obj && typeof obj === 'object' && Array.isArray(obj.rows) ? obj.rows : null);
  if (!list) return { ok: false, errors: ['reply must be a JSON object like {"rows":[...]}'] };
  if (list.length > MAX_EXTRACT_ROWS) return { ok: false, errors: [`at most ${MAX_EXTRACT_ROWS} rows`] };
  const errors = [], rows = [], warnings = [];
  list.forEach((r, i) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) { errors.push(`rows[${i}] must be an object`); return; }
    const c = spec.clean(r);
    if (c.error) { errors.push(`rows[${i}]: ${c.error}`); return; }
    const confNum = Number(r.confidence);
    const confidence = Number.isFinite(confNum) ? Math.min(1, Math.max(0, confNum)) : 0.85;
    if (confidence < 0.7) warnings.push(`rows[${i}] has low confidence (${Math.round(confidence * 100)}%) — review before importing`);
    const hint = r.source && typeof r.source === 'object' && r.source.hint ? String(r.source.hint).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 60) : '';
    rows.push({ ...c.row, confidence, source: hint ? { hint } : {} });
  });
  if (errors.length) return { ok: false, errors };
  return { ok: true, errors: [], value: { rows, warnings } };
}

module.exports = {
  RULES, cleanRule, validateProposals, describe, EXAMPLES, MAX_PROPOSALS,
  EXTRACT_SCHEMAS, EXTRACT_ALLOWED_MIMES, MAX_EXTRACT_BYTES, MAX_EXTRACT_ROWS, validateExtractedRows,
};
