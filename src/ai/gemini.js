// Gemini generateContent REST client. Key goes in a header (never in the URL, so it can't leak into logs).
// Errors carry only the HTTP status — never request/response bodies (they may contain user text).
module.exports = function gemini({ key, model, baseUrl }) {
  return {
    name: 'gemini',
    supportsInline: () => true,
    async call({ system, messages, signal }) {
      const contents = messages.map(m => {
        const parts = [];
        if (m.inlineData && m.inlineData.mimeType && m.inlineData.data) {
          parts.push({ inline_data: { mime_type: m.inlineData.mimeType, data: m.inlineData.data } });
        }
        parts.push({ text: m.text });
        return { role: m.role === 'assistant' ? 'model' : 'user', parts };
      });
      const r = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: { responseMimeType: 'application/json', temperature: 0, maxOutputTokens: 1500 },
        }),
      });
      if (!r.ok) throw Object.assign(new Error('gemini HTTP ' + r.status), { status: r.status });
      const j = await r.json().catch(() => null);
      const text = ((j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(p => p.text || '').join('');
      if (!text) throw Object.assign(new Error('gemini empty reply'), { status: 502 });
      return text;
    },
  };
};
