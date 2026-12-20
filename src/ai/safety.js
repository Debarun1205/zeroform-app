// Prompt safety, PII pseudonymization, and log scrubbing utilities (CP-49).
const MAX_CMD_LEN = 1200;

function cleanText(input, maxLen = MAX_CMD_LEN) {
  const s = String(input == null ? '' : input)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function delimitUntrusted(text) {
  const safe = cleanText(text).replace(/<\/?\s*user_instruction\s*>/gi, '[tag]');
  return `<user_instruction>\n${safe}\n</user_instruction>`;
}

function scrubSecrets(str) {
  return String(str == null ? '' : str)
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_KEY]')
    .replace(/gsk_[0-9A-Za-z]{20,}/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[0-9A-Za-z\-_.]{12,}/gi, 'Bearer [REDACTED]');
}

// Pseudonymize structured records before LLM calls; returns { safe, map }.
const PII_FIELDS = new Set(['name', 'roll', 'email', 'phone', 'student', 'student_name']);
function pseudonymize(records) {
  const map = {};
  const rev = new Map();
  let n = 0;
  const tokenFor = (prefix, val) => {
    const key = `${prefix}:${val}`;
    if (rev.has(key)) return rev.get(key);
    const tok = `${prefix}_${++n}`;
    rev.set(key, tok);
    map[tok] = val;
    return tok;
  };
  const safe = (Array.isArray(records) ? records : []).map(rec => {
    if (!rec || typeof rec !== 'object') return rec;
    const out = {};
    for (const [k, v] of Object.entries(rec)) {
      if (v != null && PII_FIELDS.has(k.toLowerCase())) {
        const prefix = k.toLowerCase().includes('roll') ? 'R' : 'P';
        out[k] = tokenFor(prefix, String(v));
      } else {
        out[k] = v;
      }
    }
    return out;
  });
  return { safe, map };
}

// Rehydrate pseudonymized values back into original strings.
function rehydrate(data, map) {
  if (!map || typeof map !== 'object') return data;
  if (typeof data === 'string') {
    return Object.prototype.hasOwnProperty.call(map, data) ? map[data] : data;
  }
  if (Array.isArray(data)) return data.map(item => rehydrate(item, map));
  if (data && typeof data === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(data)) out[k] = rehydrate(v, map);
    return out;
  }
  return data;
}

// Keep only safe summary metadata from client context (never forward names/rolls).
function sanitizeContext(ctx) {
  if (!ctx || typeof ctx !== 'object') return {};
  const out = {};
  if (Number.isFinite(+ctx.count)) out.count = Math.max(0, Math.min(10000, Math.round(+ctx.count)));
  if (Number.isFinite(+ctx.target)) out.target = Math.max(0, Math.min(60, Math.round(+ctx.target)));
  if (Number.isFinite(+ctx.size)) out.size = Math.max(1, Math.min(50, Math.round(+ctx.size)));
  if (Array.isArray(ctx.rooms)) out.rooms = ctx.rooms.slice(0, 30).map(r => cleanText(r, 20));
  if (Array.isArray(ctx.branches)) out.branches = ctx.branches.slice(0, 20).map(b => cleanText(b, 20));
  if (Array.isArray(ctx.profs)) out.profs = ctx.profs.slice(0, 40).map(p => cleanText(p, 24));
  return out;
}

module.exports = { MAX_CMD_LEN, cleanText, delimitUntrusted, scrubSecrets, pseudonymize, rehydrate, sanitizeContext };
