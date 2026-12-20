// Isolated Gemini REST provider adapter (CP-44).
const { scrubSecrets } = require('./safety');

function getConfig(env = process.env) {
  return {
    baseUrl: (env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, ''),
    model: env.GEMINI_MODEL || 'gemini-2.0-flash'
  };
}

async function generate({ apiKey, prompt, system, signal, env = process.env }) {
  if (!apiKey) {
    const err = new Error('Gemini API key not configured');
    err.code = 'NOT_CONFIGURED';
    throw err;
  }
  const { baseUrl, model } = getConfig(env);
  const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0 }
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    const err = new Error(`Gemini HTTP ${res.status}: ${scrubSecrets(txt).slice(0, 140)}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const text = data && data.candidates && data.candidates[0] && data.candidates[0].content &&
    data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
  if (typeof text !== 'string') {
    const err = new Error('Gemini returned empty response');
    err.status = 502;
    throw err;
  }
  return { text, model };
}

async function listModels({ apiKey, env = process.env, timeoutMs = 6000 }) {
  if (!apiKey) return { ok: false, configured: false, models: [] };
  const { baseUrl, model } = getConfig(env);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl}/models?key=${encodeURIComponent(apiKey)}`, { signal: ctl.signal });
    if (!res.ok) return { ok: false, configured: true, model, status: res.status, models: [] };
    const j = await res.json();
    const models = (j.models || []).slice(0, 20).map(m => String(m.name || '').replace(/^models\//, '')).filter(Boolean);
    return { ok: true, configured: true, model, models };
  } catch (e) {
    return { ok: false, configured: true, model, error: scrubSecrets(e.message).slice(0, 100), models: [] };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { generate, listModels, getConfig };
