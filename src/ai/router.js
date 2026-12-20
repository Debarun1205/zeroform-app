// Provider router: ordered fallback, timeout, 1 retry on 429/5xx, circuit breaker, one schema-repair retry.
const sleep = ms => new Promise(r => setTimeout(r, ms));
const retryable = e => e && (e.status === 429 || e.status >= 500);

function createRouter({ timeoutMs = 20000, retryDelayMs = 400, breakerFails = 3, breakerMs = 60000, now = Date.now } = {}) {
  const state = new Map();
  const st = n => state.get(n) || state.set(n, { fails: 0, openUntil: 0 }).get(n);

  async function callOnce(p, req) {
    const ac = new AbortController();
    let timer;
    const timeout = new Promise((_, rej) => { timer = setTimeout(() => { ac.abort(); rej(Object.assign(new Error(p.name + ' timeout'), { timeout: true })); }, timeoutMs); });
    try { return await Promise.race([p.call({ ...req, signal: ac.signal }), timeout]); } finally { clearTimeout(timer); }
  }
  async function callWithRetry(p, req) {
    try { return await callOnce(p, req); }
    catch (e) { if (!retryable(e)) throw e; await sleep(retryDelayMs); return callOnce(p, req); }
  }

  // task: {system, user, validate(text) -> {ok, value, errors}}. Never throws; value===null means every provider failed.
  async function tryProviders(providers, task) {
    const t0 = now(), attempts = [];
    for (const p of providers) {
      if (task.inlineData && p.supportsInline && !p.supportsInline(task.inlineData.mimeType)) {
        attempts.push({ provider: p.name, ok: false, skipped: 'unsupported-mime' });
        continue;
      }
      const s = st(p.name);
      if (s.openUntil > now()) { attempts.push({ provider: p.name, ok: false, skipped: 'circuit-open' }); continue; }
      const a0 = now();
      try {
        let msgs = [{ role: 'user', text: task.user, ...(task.inlineData ? { inlineData: task.inlineData } : {}) }];
        let text = await callWithRetry(p, { system: task.system, messages: msgs });
        let v = task.validate(text), repaired = false;
        if (!v.ok) {
          msgs = [...msgs, { role: 'assistant', text: String(text).slice(0, 2000) },
            { role: 'user', text: 'Your previous reply was invalid: ' + v.errors.slice(0, 5).join('; ') + '. Reply again with only valid JSON that follows the schema.' }];
          text = await callWithRetry(p, { system: task.system, messages: msgs });
          v = task.validate(text); repaired = true;
        }
        s.fails = 0; // transport worked, so the breaker resets even if the output was unusable
        if (!v.ok) { attempts.push({ provider: p.name, ok: false, status: 'invalid-output', ms: now() - a0 }); continue; }
        attempts.push({ provider: p.name, ok: true, ms: now() - a0, ...(repaired ? { repaired: true } : {}) });
        return { value: v.value, provider: p.name, latencyMs: now() - t0, attempts };
      } catch (e) {
        if (++s.fails >= breakerFails) { s.openUntil = now() + breakerMs; s.fails = 0; }
        attempts.push({ provider: p.name, ok: false, status: e.timeout ? 'timeout' : e.status || 'network', ms: now() - a0 });
      }
    }
    return { value: null, provider: null, latencyMs: now() - t0, attempts };
  }
  return { tryProviders, _state: state };
}
module.exports = { createRouter };
