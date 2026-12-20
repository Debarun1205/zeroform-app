// Shared deterministic Tier 3 regex command parsers (CP-35/48).
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const DN = ['mon', 'tue', 'wed', 'thu', 'fri'];
const NW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
const num = s => NW[s] || Number(s);
const hr = (n, ap) => {
  let h = Number(n);
  if (ap === 'pm' && h < 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  return h;
};
const isSoft = t => /\b(prefer|try|ideally|if possible|maybe)\b/.test(t);

function fmtHour(h) {
  const ap = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${ap}`;
}

function parseRegex(mod, rawText) {
  const t = String(rawText || '').toLowerCase();
  const hard = !isSoft(t);
  const proposals = [];
  let m;

  if (mod === 'cbcs') {
    if ((m = t.match(/(\d+)[- ]credit/))) {
      const value = +m[1];
      proposals.push({ rule: { type: 'target_credits', params: { value } }, hard, confidence: 0.9, plain: `Target ${value} credits` });
    }
    if ((m = t.match(/avoid\s*(\d+)(?::\d+)?\s*(am|pm)?/))) {
      const hour = hr(m[1], m[2] || 'am');
      const types = /lab/.test(t) ? ['lab'] : undefined;
      proposals.push({ rule: { type: 'avoid_hour', params: types ? { hour, types } : { hour } }, hard, confidence: 0.85, plain: `Avoid ${fmtHour(hour)}${types ? ' labs' : ''}` });
    }
    if (/free/.test(t)) {
      const re = /(mon|tue|wed|thu|fri)\w*\s*(morning|afternoon)?/g;
      while ((m = re.exec(t))) {
        const day = DN.indexOf(m[1]);
        const part = m[2] === 'morning' ? 'am' : m[2] === 'afternoon' ? 'pm' : 'all';
        const partLabel = part === 'am' ? ' morning' : part === 'pm' ? ' afternoon' : '';
        proposals.push({ rule: { type: 'free', params: { day, part } }, hard, confidence: 0.85, plain: `Keep ${DAYS[day]}${partLabel} free` });
      }
    }
  } else if (mod === 'teams') {
    if ((m = t.match(/teams? of (\w+)/))) {
      const value = num(m[1]);
      if (value >= 2 && value <= 20) {
        proposals.push({ rule: { type: 'team_size', params: { value } }, hard, confidence: 0.9, plain: `Teams of ${value}` });
      }
    }
    if ((m = t.match(/at least (\w+) (?:female|girl|woman)/))) {
      const count = num(m[1]);
      if (count >= 0 && count <= 10) {
        proposals.push({ rule: { type: 'min_attr', params: { attr: 'female', count } }, hard, confidence: 0.88, plain: `At least ${count} female per team` });
      }
    }
    if (/balanc|skill/.test(t)) {
      proposals.push({ rule: { type: 'skill_balance', params: { enabled: true } }, hard: false, confidence: 0.75, plain: 'Balance skills across teams' });
    }
  } else if (mod === 'exam') {
    if ((m = t.match(/roll\s*#?\s*((?:it|ece|cse|ee|me)-?\d+)/i))) {
      let roll = m[1].toUpperCase();
      if (!roll.includes('-')) roll = roll.replace(/^([A-Z]+)(\d)/, '$1-$2');
      proposals.push({ rule: { type: 'pin', params: { roll, zone: 'ground_front' } }, hard, confidence: 0.9, plain: `Pin ${roll} to ground-floor front row` });
    }
    if (/alternat/.test(t)) {
      proposals.push({ rule: { type: 'alternate', params: { attr: 'branch' } }, hard, confidence: 0.88, plain: 'Alternate branches across columns' });
    }
  } else if (mod === 'tch') {
    if ((m = t.match(/between\s*(\d+)\s*(am|pm)?\s*(?:and|to|-)\s*(\d+)\s*(am|pm)/))) {
      const from = hr(m[1], m[2] || 'am');
      const to = hr(m[3], m[4]);
      if (to > from) {
        proposals.push({ rule: { type: 'window', params: { from, to } }, hard, confidence: 0.9, plain: `Schedule between ${fmtHour(from)} and ${fmtHour(to)}` });
      }
    }
    if ((m = t.match(/(?:no more than|max(?:imum)?|not more than)\s*(\w+)\s*consecutive|(\w+)\s*consecutive/))) {
      const value = num(m[1] || m[2]);
      if (value >= 1 && value <= 10) {
        proposals.push({ rule: { type: 'max_consecutive', params: { value } }, hard, confidence: 0.85, plain: `Max ${value} consecutive lectures` });
      }
    }
    if ((m = t.match(/prof\.?\s*(\w+)[^.]*?\b(mon|tue|wed|thu|fri)\w*(?:\s*(?:and|,|&)\s*(mon|tue|wed|thu|fri)\w*)*/))) {
      const prof = m[1][0].toUpperCase() + m[1].slice(1);
      const days = [...new Set([...t.slice(t.indexOf(m[1])).matchAll(/(mon|tue|wed|thu|fri)/g)].map(x => DN.indexOf(x[1])))];
      if (days.length) {
        proposals.push({ rule: { type: 'only_days', params: { prof, days } }, hard, confidence: 0.88, plain: `Prof. ${prof} only on ${days.map(d => DAYS[d]).join(', ')}` });
      }
    }
  }

  return proposals;
}

module.exports = { parseRegex };
