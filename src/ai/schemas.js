// Strict runtime schema validation for AI command proposals (CP-23/35/45/46).
const { cleanText } = require('./safety');

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const toInt = (v, lo, hi) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < lo || n > hi) return null;
  return n;
};
const cleanStr = (v, max = 60) => (typeof v === 'string' && v.trim() ? cleanText(v, max) : null);

const RULE_VALIDATORS = {
  cbcs: {
    target_credits: p => {
      const v = toInt(p.value, 1, 40);
      return v == null ? null : { value: v };
    },
    avoid_hour: p => {
      const h = toInt(p.hour, 0, 23);
      if (h == null) return null;
      const out = { hour: h };
      if (Array.isArray(p.types)) {
        const types = p.types.filter(t => ['core', 'elective', 'lab'].includes(t));
        if (types.length) out.types = [...new Set(types)];
      }
      return out;
    },
    free: p => {
      const day = toInt(p.day, 0, 4);
      const part = ['am', 'pm', 'all'].includes(p.part) ? p.part : 'all';
      return day == null ? null : { day, part };
    },
    lock: p => {
      const course = cleanStr(p.course, 80);
      return course ? { course } : null;
    },
    prefer_day: p => {
      const day = toInt(p.day, 0, 4);
      if (day == null) return null;
      const out = { day };
      const course = cleanStr(p.course, 80);
      if (course) out.course = course;
      return out;
    }
  },
  teams: {
    team_size: p => {
      const v = toInt(p.value, 2, 20);
      return v == null ? null : { value: v };
    },
    min_attr: p => {
      const attr = cleanStr(p.attr, 24);
      const count = toInt(p.count, 0, 10);
      return attr && count != null ? { attr: attr.toLowerCase(), count } : null;
    },
    skill_balance: p => ({ enabled: p.enabled !== false })
  },
  exam: {
    alternate: p => {
      const attr = cleanStr(p.attr || 'branch', 24);
      return attr ? { attr: attr.toLowerCase() } : null;
    },
    pin: p => {
      const roll = cleanStr(p.roll, 30);
      if (!roll) return null;
      const zone = ['ground_front', 'ground', 'front', 'any'].includes(p.zone) ? p.zone : 'ground_front';
      return { roll: roll.toUpperCase(), zone };
    },
    block_seat: p => {
      const room = toInt(p.room, 1, 9999);
      const row = toInt(p.row, 0, 30);
      const col = toInt(p.col, 0, 30);
      return room != null && row != null && col != null ? { room, row, col } : null;
    },
    buffer: p => {
      const n = toInt(p.n, 0, 5);
      return n == null ? null : { n };
    }
  },
  tch: {
    window: p => {
      const from = toInt(p.from, 0, 23);
      const to = toInt(p.to, 1, 24);
      return from != null && to != null && to > from ? { from, to } : null;
    },
    max_consecutive: p => {
      const v = toInt(p.value, 1, 10);
      return v == null ? null : { value: v };
    },
    only_days: p => {
      const prof = cleanStr(p.prof, 40);
      if (!prof || !Array.isArray(p.days)) return null;
      const days = [...new Set(p.days.map(d => toInt(d, 0, 4)).filter(d => d != null))];
      return days.length ? { prof, days } : null;
    },
    move: p => {
      const lecture = cleanStr(p.lecture, 80);
      if (!lecture) return null;
      const out = { lecture };
      if (p.to && typeof p.to === 'object') {
        const day = toInt(p.to.day, 0, 4);
        const hour = toInt(p.to.hour, 0, 23);
        if (day != null && hour != null) out.to = { day, hour };
      }
      return out;
    }
  }
};

function allowedRuleTypes(mod) {
  return Object.keys(RULE_VALIDATORS[mod] || {});
}

function validateProposals(mod, raw) {
  const validators = RULE_VALIDATORS[mod];
  if (!validators) return { proposals: [], dropped: 0, error: 'Unknown module' };
  const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.proposals) ? raw.proposals : null);
  if (!list) return { proposals: [], dropped: 0, error: 'Expected proposals array' };

  const proposals = [];
  let dropped = 0;
  for (const item of list.slice(0, 20)) {
    if (!item || typeof item !== 'object' || !item.rule || typeof item.rule !== 'object') {
      dropped++;
      continue;
    }
    const type = String(item.rule.type || '').trim();
    const fn = validators[type];
    if (!fn) { dropped++; continue; }
    const params = fn(item.rule.params && typeof item.rule.params === 'object' ? item.rule.params : {});
    if (!params) { dropped++; continue; }
    const hard = typeof item.hard === 'boolean' ? item.hard : true;
    const confidence = isNum(item.confidence) ? clamp(item.confidence, 0, 1) : 0.7;
    const plain = cleanStr(item.plain, 180) || type.replace(/_/g, ' ');
    proposals.push({
      rule: { type, params },
      hard,
      confidence: Math.round(confidence * 100) / 100,
      plain
    });
  }
  return { proposals, dropped };
}

module.exports = { RULE_VALIDATORS, allowedRuleTypes, validateProposals };
