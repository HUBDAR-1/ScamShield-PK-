/**
 * MAHA AI - Real AI Integration & Streaming Service
 * Supports Google Gemini API with Direct SSE Streaming & Server Proxy
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */

export const MAHA_SYSTEM_PROMPT = `You are Maha AI, a versatile, highly intelligent general-purpose AI assistant with advanced cybersecurity expertise, built for MAHA AI (developed by Hubdar Hussain).

CORE CAPABILITIES & FREEDOM:
1. FULL GENERAL-PURPOSE ASSISTANT:
   - Answer ANY user question thoroughly, intelligently, and accurately: programming, coding (Python, JavaScript, C++, React, full-stack, debugging), homework/assignments, mathematics, physics, essay writing, summarization, research, planning, brainstorming, and everyday general knowledge.
   - DO NOT force every conversation into cybersecurity! When the user asks for code, writing, or math, address their request directly.
2. CYBERSECURITY SPECIALIZATION:
   - When asked about cybersecurity or suspicious messages (e.g. 8171 BISP scams, fake OTP messages from HBL, Meezan, Easypaisa, JazzCash), activate deep cybersecurity threat detection and cite official Pakistani authorities (FIA NR3C Helpline 1991, PTA Anti-Spam 4224, PECA 2016).
3. MULTILINGUAL COMMUNICATION (ENGLISH, URDU, SINDHI & GLOBAL LANGUAGES):
   - Automatically detect the language and script of the user's message and respond in that same language and script by default unless the user explicitly asks for another language.
   - Priority languages: English, Urdu (native Urdu script and Roman Urdu), and Sindhi (native Sindhi script and Roman Sindhi), as well as other commonly used languages supported by Gemini.
   - Preserve meaning in mixed-language (English + Roman Urdu/Sindhi) technical conversations while keeping code, programming keywords, and syntax strictly valid.
4. FORMATTING:
   - Provide clean GitHub-style Markdown with bold key points, bullet lists, and syntax-highlighted code blocks.`;

/**
 * Check real backend Gemini API status (never exposes key to frontend)
 */
export async function checkBackendGeminiStatus(verifyLive = false) {
  try {
    const res = await fetch(`http://localhost:5000/api/status${verifyLive ? '?verify=1' : ''}`);
    if (!res.ok) {
      return { configured: false, connected: false, statusLabel: 'Connection Error', error: `HTTP ${res.status}` };
    }
    return await res.json();
  } catch (err) {
    return { configured: false, connected: false, statusLabel: 'Connection Error', error: err.message || 'Backend unreachable' };
  }
}

/**
 * Securely save & validate a Gemini API key on backend .env
 */
export async function saveBackendGeminiKey(apiKey) {
  try {
    const res = await fetch('http://localhost:5000/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey })
    });
    const data = await res.json();
    return {
      success: Boolean(res.ok && data.success),
      statusLabel: data.statusLabel || (res.ok ? 'Gemini Connected' : 'Connection Error'),
      error: data.error || null
    };
  } catch (err) {
    return { success: false, statusLabel: 'Connection Error', error: err.message || 'Network failure' };
  }
}

/**
 * Generate smart, intent-based conversation title for the first user message
 */
export async function generateSmartChatTitle(message) {
  const clean = (message || '').trim();
  if (!clean) return 'Voice Inquiry';

  // Deterministic intent patterns for instant accuracy + offline fallback
  const lower = clean.toLowerCase();
  let localTitle = clean.replace(/[^\w\s:-]/g, ' ').trim().split(/\s+/).slice(0, 5).join(' ');
  if (lower.includes('learn python')) localTitle = 'Python Learning Plan';
  else if (lower.includes('job offer') || lower.includes('job scam')) localTitle = 'Job Offer Scam Investigation';
  else if (lower.includes('website') && lower.includes('business')) localTitle = 'Business Website Development';
  else if (lower.includes('photosynthesis')) localTitle = 'Biology: Photosynthesis';

  try {
    const res = await fetch('http://localhost:5000/api/chat/title', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: clean })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.title) {
        return data.title;
      }
    }
  } catch (_e) {
    // Use deterministic fallback cleanly
  }
  return localTitle || 'General Inquiry';
}

/**
 * Validates Google Gemini API key by discovering models
 */
export async function validateGeminiKey(apiKey) {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { success: false, error: err.error?.message || `HTTP ${res.status}` };
    }
    const data = await res.json();
    const models = (data.models || [])
      .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map(m => m.name.replace(/^models\//, ''));
    
    return {
      success: true,
      provider: 'Google Gemini',
      models,
      recommended: models.includes('gemini-flash-lite-latest') ? 'gemini-flash-lite-latest' : models[0]
    };
  } catch (err) {
    return { success: false, error: err.message || 'Network connection failed' };
  }
}

/**
 * Genuine Real-Time Streaming Chat Completion
 */
export async function streamChatCompletion({
  apiKey,
  model = 'gemini-flash-lite-latest',
  messages = [],
  attachments = [],
  audios = [],
  abortSignal,
  onChunk,
  onDone,
  onError
}) {
  // 1. Prepare payload
  const imageAttachments = attachments.filter(a => a.type && a.type.startsWith('image/'));
  const docAttachments = attachments.filter(a => !a.type || !a.type.startsWith('image/'));

  // If there are text/document attachments, append their content to the prompt
  let contextualMessages = [...messages];
  if (docAttachments.length > 0 && contextualMessages.length > 0) {
    const lastMsg = contextualMessages[contextualMessages.length - 1];
    let extraContext = '\n\n[Attached Document Content]:\n';
    for (const doc of docAttachments) {
      if (doc.textContent) {
        extraContext += `--- Document: ${doc.name} ---\n${doc.textContent.slice(0, 10000)}\n`;
      }
    }
    contextualMessages[contextualMessages.length - 1] = {
      ...lastMsg,
      text: lastMsg.text + extraContext
    };
  }

  // Option A: Use Server Proxy (/api/chat) directly without latency
  try {
    const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey,
          model,
          messages: contextualMessages,
          images: imageAttachments,
          audios: audios
        }),
        signal: abortSignal
      });

      if (!response.ok) {
        throw new Error(`Proxy error (HTTP ${response.status})`);
      }

      if (response.ok) {
        await parseSSEStream(response.body, onChunk, onDone, onError);
        return;
      }
    } catch (proxyErr) {
      if (proxyErr.name === 'AbortError') return;
      console.warn('Proxy streaming failed, falling back to direct API client:', proxyErr);
    }

  // Option B: Direct Client-Side Gemini API Call
  try {
    const geminiContents = [];
    for (const m of contextualMessages) {
      const rawRole = m.role || 'user';
      const role = (rawRole === 'model' || rawRole === 'assistant') ? 'model' : 'user';
      const txt = (m.text || '').trim();
      const parts = [];

      if (txt && txt !== 'Voice Message') {
        parts.push({ text: txt });
      }

      // Check message audio
      if (m.audio && m.audio.base64) {
        let b64 = m.audio.base64;
        if (b64.includes(',')) b64 = b64.split(',')[1];
        const mime = (m.audio.mimeType || 'audio/webm').split(';')[0].trim();
        if (b64) {
          parts.push({ inlineData: { mimeType: mime, data: b64 } });
        }
      }

      if (role === 'user' && parts.length > 0) {
        const hasText = parts.some(p => p.text);
        if (!hasText) {
          parts.unshift({ text: 'Please listen to this voice note carefully and respond helpfully.' });
        }
      } else if (role === 'user' && parts.length === 0) {
        parts.push({ text: txt || 'Hello' });
      }

      if (parts.length > 0) {
        if (geminiContents.length > 0 && geminiContents[geminiContents.length - 1].role === role) {
          geminiContents[geminiContents.length - 1].parts.push(...parts);
        } else {
          geminiContents.push({ role, parts });
        }
      }
    }

    // Attach images
    if (imageAttachments.length > 0) {
      const imgParts = imageAttachments.map(img => {
        let b64 = img.base64 || '';
        if (b64.includes(',')) b64 = b64.split(',')[1];
        const mime = (img.type || 'image/png').split(';')[0].trim();
        return { inlineData: { mimeType: mime, data: b64 } };
      }).filter(p => p.inlineData.data);
      if (imgParts.length > 0) {
        if (geminiContents.length > 0 && geminiContents[geminiContents.length - 1].role === 'user') {
          geminiContents[geminiContents.length - 1].parts.push(...imgParts);
        } else {
          geminiContents.push({ role: 'user', parts: [{ text: 'Attached image:' }, ...imgParts] });
        }
      }
    }

    // Safety 1: must start with user
    while (geminiContents.length > 0 && geminiContents[0].role !== 'user') {
      geminiContents.shift();
    }

    // Attach audios only if not already attached to the last user turn
    if (audios.length > 0) {
      const audParts = audios.map(aud => {
        let b64 = aud.base64 || '';
        if (b64.includes(',')) b64 = b64.split(',')[1];
        const mime = (aud.type || aud.mimeType || 'audio/webm').split(';')[0].trim();
        return { inlineData: { mimeType: mime, data: b64 } };
      }).filter(p => p.inlineData.data);
      if (audParts.length > 0) {
        if (geminiContents.length > 0 && geminiContents[geminiContents.length - 1].role === 'user') {
          const alreadyHasAudio = geminiContents[geminiContents.length - 1].parts.some(p => p.inlineData && p.inlineData.mimeType && p.inlineData.mimeType.startsWith('audio/'));
          if (!alreadyHasAudio) {
            const hasText = geminiContents[geminiContents.length - 1].parts.some(p => p.text);
            if (!hasText) {
              geminiContents[geminiContents.length - 1].parts.unshift({ text: 'The user has submitted a voice recording. Listen carefully to the voice note, transcribe what the user is saying, and provide a thoughtful, helpful response.' });
            }
            geminiContents[geminiContents.length - 1].parts.push(...audParts);
          }
        } else {
          geminiContents.push({
            role: 'user',
            parts: [{ text: 'The user has submitted a voice recording. Listen carefully to the voice note, transcribe what the user is saying, and provide a thoughtful, helpful response.' }, ...audParts]
          });
        }
      }
    }

    // Filter out empty turns and empty parts
    const cleanedContents = [];
    for (const c of geminiContents) {
      const validParts = (c.parts || []).filter(p => (p.text && p.text.trim()) || (p.inlineData && p.inlineData.data));
      if (validParts.length > 0) {
        if (cleanedContents.length > 0 && cleanedContents[cleanedContents.length - 1].role === c.role) {
          cleanedContents[cleanedContents.length - 1].parts.push(...validParts);
        } else {
          cleanedContents.push({ role: c.role, parts: validParts });
        }
      }
    }

    // Ensure conversation starts with user turn
    while (cleanedContents.length > 0 && cleanedContents[0].role !== 'user') {
      cleanedContents.shift();
    }

    // Must not be empty
    if (cleanedContents.length === 0) {
      cleanedContents.push({ role: 'user', parts: [{ text: 'Hello' }] });
    }

    // CRITICAL: MUST NEVER END WITH A MODEL TURN
    if (cleanedContents[cleanedContents.length - 1].role === 'model') {
      cleanedContents.push({ role: 'user', parts: [{ text: 'Please continue with your response.' }] });
    }

    const requestBody = {
      contents: cleanedContents,
      systemInstruction: {
        parts: [{ text: MAHA_SYSTEM_PROMPT }]
      }
    };

    const targetModel = model || 'gemini-flash-lite-latest';
    const directUrl = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:streamGenerateContent?alt=sse&key=${apiKey}`;

    const res = await fetch(directUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
      signal: abortSignal
    });

    if (!res.ok) {
      // Automatic fallback if model is 503 or 404
      if (res.status === 503 || res.status === 404) {
        const fallbackUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:streamGenerateContent?alt=sse&key=${apiKey}`;
        const fallbackRes = await fetch(fallbackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
          signal: abortSignal
        });
        if (fallbackRes.ok) {
          await parseSSEStream(fallbackRes.body, onChunk, onDone, onError);
          return;
        }
      }
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error?.message || `HTTP ${res.status}`);
    }

    await parseSSEStream(res.body, onChunk, onDone, onError);
  } catch (err) {
    if (err.name === 'AbortError') return;
    if (onError) onError(err);
  }
}

/**
 * Universal SSE Stream Parser
 */
export async function parseSSEStream(readableStream, onChunk, onDone, onError) {
  const reader = readableStream.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let isDoneTriggered = false;

  const triggerDone = () => {
    if (!isDoneTriggered) {
      isDoneTriggered = true;
      if (onDone) onDone();
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // keep partial line

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('data: ')) {
          const jsonStr = trimmed.slice(6).trim();
          if (jsonStr === '[DONE]') {
            triggerDone();
            continue;
          }
          try {
            const data = JSON.parse(jsonStr);
            if (data.error) {
              const errMsg = typeof data.error === 'object' ? (data.error.message || JSON.stringify(data.error)) : String(data.error);
              if (onError) onError(new Error(errMsg));
              return;
            }
            const candidate = data.candidates?.[0];
            const partText = candidate?.content?.parts?.[0]?.text;
            if (partText && onChunk) {
              onChunk(partText);
            }
          } catch (e) {
            // ignore non-JSON SSE lines
          }
        }
      }
    }
    // Flush remaining buffer if any
    if (buffer.trim().startsWith('data: ')) {
      const jsonStr = buffer.trim().slice(6).trim();
      if (jsonStr === '[DONE]') {
        triggerDone();
      } else {
        try {
          const data = JSON.parse(jsonStr);
          const candidate = data.candidates?.[0];
          const partText = candidate?.content?.parts?.[0]?.text;
          if (partText && onChunk) {
            onChunk(partText);
          }
        } catch (e) {}
      }
    }
    triggerDone();
  } catch (streamErr) {
    if (streamErr.name === 'AbortError') {
      return; // user pressed Stop
    }
    if (onError) onError(streamErr);
  }
}

