// Isolated Groq OpenAI-compatible provider adapter (CP-44).
const { scrubSecrets } = require('./safety');

function getConfig(env = process.env) {
  return {
    baseUrl: (env.GROQ_API_BASE || 'https://api.groq.com/openai/v1').replace(/\/+$/, ''),
    model: env.GROQ_TEXT_MODEL || 'llama-3.3-70b-versatile'
  };
}

async function generate({ apiKey, prompt, system, signal, env = process.env }) {
  if (!apiKey) {
    const err = new Error('Groq API key not configured');
    err.code = 'NOT_CONFIGURED';
    throw err;
  }
  const { baseUrl, model } = getConfig(env);
  const url = `${baseUrl}/chat/completions`;
  const messages = [];
  if (system) messages.push({ role: 'system', content: system });
  messages.push({ role: 'user', content: prompt });

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages, response_format: { type: 'json_object' }, temperature: 0 }),
    signal
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    const err = new Error(`Groq HTTP ${res.status}: ${scrubSecrets(txt).slice(0, 140)}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (typeof text !== 'string') {
    const err = new Error('Groq returned empty response');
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
    const res = await fetch(`${baseUrl}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: ctl.signal
    });
    if (!res.ok) return { ok: false, configured: true, model, status: res.status, models: [] };
    const j = await res.json();
    const models = (j.data || []).slice(0, 20).map(m => String(m.id || '')).filter(Boolean);
    return { ok: true, configured: true, model, models };
  } catch (e) {
    return { ok: false, configured: true, model, error: scrubSecrets(e.message).slice(0, 100), models: [] };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { generate, listModels, getConfig };
