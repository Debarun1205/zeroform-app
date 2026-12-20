// Tier 3: deterministic parsers (ported from workspace.html parse()). Pure: text -> proposals, never mutates state.
const { cleanRule, describe } = require('./schemas');
const DN = ['mon', 'tue', 'wed', 'thu', 'fri'];
const NW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const num = s => NW[s] || +s;
const hr = (n, ap) => { n = +n; if (ap === 'pm' && n < 12) n += 12; if (ap === 'am' && n === 12) n = 0; return n; };
const r = (type, params) => ({ type, params, hard: true, confidence: 0.6 });
const cap = s => s[0].toUpperCase() + s.slice(1);

const P = {
  cbcs(t) {
    const o = []; let m;
    if ((m = t.match(/(\d+)[- ]credit/))) o.push(r('target_credits', { credits: +m[1] }));
    if ((m = t.match(/avoid\s*(\d+)(?::\d+)?\s*(am|pm)?/))) o.push(r('avoid_hour', { hour: hr(m[1], m[2] || 'am') }));
    if (/free/.test(t)) {
      const re = /(mon|tue|wed|thu|fri)\w*\s*(morning|afternoon)?/g;
      while ((m = re.exec(t))) o.push(r('free', { day: DN.indexOf(m[1]), part: m[2] === 'morning' ? 'am' : m[2] === 'afternoon' ? 'pm' : 'all' }));
    }
    return o;
  },
  teams(t) {
    const o = []; let m;
    if (/\b(?:empty|clear|reset|dissolve)\s+(?:all\s+)?(?:the\s+)?teams?\b|\b(?:unassign|de[- ]?assign|remove)\s+(?:all|everyone|everybody)\b/.test(t)) {
      o.push(r('clear_teams', {}));
    }
    if ((m = t.match(/\b(?:unassign|de[- ]?assign)\s+(?:student\s+|member\s+|roll\s*#?\s*|#)?(\d+)\b/))) {
      o.push(r('unassign_member', { roll: +m[1] }));
    } else if ((m = t.match(/\b(?:remove|delete|drop)\s+(?:student\s+|member\s+|roll\s*#?\s*|#)?(\d+)\b/))) {
      o.push(r('remove_member', { roll: +m[1] }));
    }
    if ((m = t.match(/teams? of (\w+)/))) o.push(r('team_size', { size: num(m[1]) }));
    if ((m = t.match(/at least (\w+) (?:female|girl|woman)/))) o.push(r('min_attr', { attr: 'female', count: num(m[1]) }));
    return o;
  },
  exam(t) {
    const o = []; let m;
    if ((m = t.match(/roll\s*#?\s*([a-z]{2,5}-?\d+)/i))) {
      let x = m[1].toUpperCase(); if (!x.includes('-')) x = x.replace(/^([A-Z]+)/, '$1-');
      o.push(r('pin', { roll: x }));
    }
    return o;
  },
  tch(t) {
    const o = []; let m;
    if ((m = t.match(/between\s*(\d+)\s*(am|pm)?\s*(?:and|to|-)\s*(\d+)\s*(am|pm)/))) o.push(r('window', { from: hr(m[1], m[2] || 'am'), to: hr(m[3], m[4]) }));
    if ((m = t.match(/(?:no more than|max(?:imum)?|not more than)\s*(\w+)\s*consecutive|(\w+)\s*consecutive/))) { const n = num(m[1] || m[2]); if (n) o.push(r('max_consecutive', { n })); }
    if ((m = t.match(/prof\.?\s*(\w+)[^.]*?\b(mon|tue|wed|thu|fri)\w*(?:\s*(?:and|,|&)\s*(mon|tue|wed|thu|fri)\w*)*/))) {
      const days = [...t.slice(t.indexOf(m[1])).matchAll(/(mon|tue|wed|thu|fri)/g)].map(x => DN.indexOf(x[1]));
      o.push(r('only_days', { prof: cap(m[1]), days: [...new Set(days)].sort() }));
    }
    return o;
  },
};

function parseRegex(module, text) {
  const t = String(text).toLowerCase();
  const fn = P[module]; if (!fn) return [];
  const out = [], seen = new Set();
  const add = rule => { const c = cleanRule(module, rule); if (c.rule) { const k = c.rule.type + JSON.stringify(c.rule.params); if (!seen.has(k)) { seen.add(k); out.push({ ...c.rule, plain: describe(c.rule) }); } } };
  fn(t).forEach(add);
  if (!out.length && (/arrange|build|schedule|seat|make|assign|form|alternat/.test(t))) add(r('solve', {}));
  return out;
}
module.exports = { parseRegex };
