/* services/geminiClient.js — Gemini generateContent client for audio analysis
 * Sends ONLY compressed audio (inline base64) with a strict JSON schema request.
 */
(function () {
  const BASE = 'https://generativelanguage.googleapis.com/v1beta';
  const C = {};

  // The structured analysis schema we ask Gemini to return.
  const ANALYSIS_INSTRUCTION = [
    'You are an expert short-form video editor for a VTuber creator.',
    'You are given ONLY the audio track of a vertical green-screen VTuber clip.',
    'Analyze the speech and produce an editing plan for a YouTube Short.',
    'The speech may be Arabic or English; transcribe in the original language.',
    'Return STRICT JSON only (no markdown, no commentary) matching this shape:',
    '{',
    '  "language": "ar|en|mixed",',
    '  "summary": "one line topic",',
    '  "transcript": [{"start": seconds, "end": seconds, "text": "..."}],',
    '  "captions": [{"start": seconds, "end": seconds, "words": [{"w":"word","start":s,"end":s}]}],',
    '  "scenes": [{"start": s, "end": s, "label": "...", "energy": "low|mid|high"}],',
    '  "timeline": [{"start": s, "end": s, "type":"talk|hook|punchline|cta", "note":"..."}],',
    '  "broll": [{"start": s, "end": s, "idea": "...", "searchQuery":"..."}],',
    '  "requiredAssets": [{"name":"...","type":"image|video|meme|sound_effect|background|bgm|sticker","searchQuery":"...","reason":"...","confident": true|false}],',
    '  "memes": [{"start": s, "at": s, "idea":"...","searchQuery":"..."}],',
    '  "searchKeywords": ["..."],',
    '  "popEffects": [{"at": s, "suggested":"pop_scale|pop_shake|pop_flash|pop_zoom|pop_slide","reason":"..."}],',
    '  "soundEffects": [{"at": s, "idea":"...","searchQuery":"..."}]',
    '}',
    'Rules:',
    '- Caption words must be short (TikTok style, 1 word per token) with accurate timing.',
    '- If you cannot CONFIDENTLY determine an asset, set "confident": false so the user can upload manually. Do NOT invent asset URLs.',
    '- Keep timings within the audio duration. Use seconds with up to 2 decimals.'
  ].join('\n');

  /**
   * Analyze audio blob.
   * @param {Object} p {apiKey, model, audioBase64, mimeType, durationSec, onProgress}
   * @returns {Object} parsed analysis
   */
  C.analyzeAudio = async function (p) {
    if (!p.apiKey) throw new Error('No active API key. Add one in Settings → Gemini.');
    if (!p.audioBase64) throw new Error('No audio provided.');

    const body = {
      systemInstruction: { parts: [{ text: ANALYSIS_INSTRUCTION }] },
      contents: [{
        role: 'user',
        parts: [
          { text: 'Audio duration: ' + (p.durationSec || '?') + 's. Analyze and return the JSON plan.' },
          { inlineData: { mimeType: p.mimeType || 'audio/ogg', data: p.audioBase64 } }
        ]
      }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
        maxOutputTokens: 8192
      }
    };

    const url = BASE + '/models/' + encodeURIComponent(p.model) + ':generateContent?key=' + encodeURIComponent(p.apiKey);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const txt = await res.text().catch(function () { return ''; });
      const err = new Error('Gemini request failed (' + res.status + '): ' + txt.slice(0, 300));
      err.status = res.status;
      err.body = txt;
      throw err;
    }

    const json = await res.json();
    const cand = json.candidates && json.candidates[0];
    const text = cand && cand.content && cand.content.parts
      ? cand.content.parts.map(function (x) { return x.text || ''; }).join('')
      : '';

    if (!text) throw new Error('Empty response from Gemini.');

    return C.parseJson(text);
  };

  C.parseJson = function (text) {
    // Strip code fences if present.
    let t = text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/,'').trim();
    try {
      return JSON.parse(t);
    } catch (e) {
      // Attempt to recover the first {...} block.
      const m = t.match(/\{[\s\S]*\}/);
      if (m) { try { return JSON.parse(m[0]); } catch (e2) {} }
      throw new Error('Could not parse Gemini JSON output.');
    }
  };

  /** Test a key by hitting the models endpoint (cheap, no generation cost). */
  C.testConnection = async function (apiKey) {
    const res = await fetch(BASE + '/models?key=' + encodeURIComponent(apiKey) + '&pageSize=1');
    if (!res.ok) {
      const txt = await res.text().catch(function () { return ''; });
      throw new Error('Connection failed (' + res.status + '): ' + txt.slice(0, 160));
    }
    return true;
  };

  window.ASS.geminiClient = C;
})();
