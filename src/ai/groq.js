// Groq (OpenAI-compatible chat.completions) client. Same error discipline as gemini.js.
module.exports = function groq({ key, model, baseUrl }) {
  return {
    name: 'groq',
    async call({ system, messages, signal }) {
      const r = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify({
          model, temperature: 0, max_tokens: 700, response_format: { type: 'json_object' },
          messages: [{ role: 'system', content: system }, ...messages.map(m => ({ role: m.role, content: m.text }))],
        }),
      });
      if (!r.ok) throw Object.assign(new Error('groq HTTP ' + r.status), { status: r.status });
      const j = await r.json().catch(() => null);
      const text = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      if (!text) throw Object.assign(new Error('groq empty reply'), { status: 502 });
      return text;
    },
  };
};
