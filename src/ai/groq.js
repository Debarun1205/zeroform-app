// Groq (OpenAI-compatible chat.completions) client. Same error discipline as gemini.js.
const TEXT_MIMES = new Set(['text/plain', 'text/csv']);
module.exports = function groq({ key, model, baseUrl }) {
  return {
    name: 'groq',
    supportsInline: mime => !mime || TEXT_MIMES.has(String(mime).toLowerCase()),
    async call({ system, messages, signal }) {
      const mapped = messages.map(m => {
        if (m.inlineData && TEXT_MIMES.has(String(m.inlineData.mimeType || '').toLowerCase()) && m.inlineData.data) {
          const decoded = Buffer.from(m.inlineData.data, 'base64').toString('utf8').slice(0, 16000).replace(/<\/?document_text>/gi, '');
          return { role: m.role, content: `${m.text}\n<document_text>\n${decoded}\n</document_text>` };
        }
        return { role: m.role, content: m.text };
      });
      const r = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify({
          model, temperature: 0, max_tokens: 1500, response_format: { type: 'json_object' },
          messages: [{ role: 'system', content: system }, ...mapped],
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
