"""
MAHA AI - Secure Full-Stack Server and Streaming Proxy
Team ShieldForge
Developer: Hubdar Hussain (Vibe Coder · Website Developer)
Run: python serve.py
"""
import os
import json
import urllib.request
import urllib.error
import urllib.parse
import http.server
import socketserver
import threading
import sys
import re
import io
import base64
import studio_engine

MAX_UPLOAD_BYTES = 8 * 1024 * 1024
MAX_EXTRACTED_CHARS = 100000
ALLOWED_IMAGE_MIMES = {'image/png', 'image/jpeg', 'image/jpg', 'image/webp'}


def _validate_image_screenshot(screenshot):
    """Validate screenshot MIME, Base64 encoding, and decoded byte size without logging raw Base64."""
    if not isinstance(screenshot, dict):
        return None, None, 'Invalid screenshot payload.'
    s_mime = (screenshot.get('type') or '').split(';')[0].strip().lower()
    if s_mime == 'image/jpg':
        s_mime = 'image/jpeg'
    if s_mime not in ALLOWED_IMAGE_MIMES:
        return None, None, f'Unsupported image format "{s_mime or "unknown"}". Supported: PNG, JPEG, WEBP.'
    raw_b64 = (screenshot.get('base64') or '').strip()
    if not raw_b64:
        return None, None, 'Screenshot Base64 image data is missing or empty.'
    if ',' in raw_b64 and raw_b64.startswith('data:'):
        raw_b64 = raw_b64.split(',', 1)[1].strip()
    try:
        decoded = base64.b64decode(raw_b64, validate=True)
    except Exception:
        return None, None, 'Invalid Base64 image data.'
    if not decoded:
        return None, None, 'Decoded image file is empty.'
    if len(decoded) > MAX_UPLOAD_BYTES:
        return None, None, f'Image exceeds maximum allowed size ({MAX_UPLOAD_BYTES // (1024 * 1024)} MB).'
    return s_mime, raw_b64, None


def _extract_document_text(file_name='', mime_type='', file_base64='', fallback_text=''):
    """Extract readable text from PDF (pypdf), DOCX (python-docx), or plain text files."""
    if not file_base64:
        txt = (fallback_text or '').strip()
        if not txt:
            return '', {'format': 'text', 'charCount': 0, 'note': 'Document content is empty.'}, 'Document content is empty.'
        return txt[:MAX_EXTRACTED_CHARS], {'format': 'text', 'charCount': len(txt), 'truncated': len(txt) > MAX_EXTRACTED_CHARS}, None

    raw_b64 = file_base64.strip()
    if ',' in raw_b64 and raw_b64.startswith('data:'):
        raw_b64 = raw_b64.split(',', 1)[1].strip()
    try:
        raw_bytes = base64.b64decode(raw_b64, validate=True)
    except Exception:
        return '', None, 'Invalid Base64 document payload.'

    if not raw_bytes:
        return '', None, 'Uploaded document is empty (0 bytes).'
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        return '', None, f'Uploaded document exceeds maximum allowed size ({MAX_UPLOAD_BYTES // (1024 * 1024)} MB).'

    lower_name = (file_name or '').lower()
    mime = (mime_type or '').split(';')[0].strip().lower()

    if lower_name.endswith('.pdf') or mime == 'application/pdf':
        try:
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(raw_bytes))
            if getattr(reader, 'is_encrypted', False):
                return '', None, 'PDF is password-protected/encrypted and cannot be extracted.'
            pages_text = []
            for idx, page in enumerate(reader.pages):
                ptxt = (page.extract_text() or '').strip()
                if ptxt:
                    pages_text.append(ptxt)
            full_text = '\n\n'.join(pages_text).strip()
            if not full_text:
                return '', {
                    'format': 'pdf',
                    'pages': len(reader.pages),
                    'charCount': 0,
                    'note': 'No embedded text found in PDF (scanned/image-only PDF; OCR is not enabled).'
                }, 'PDF contains no extractable text (scanned/image-only PDF; OCR is not enabled).'
            truncated = len(full_text) > MAX_EXTRACTED_CHARS
            return full_text[:MAX_EXTRACTED_CHARS], {
                'format': 'pdf',
                'pages': len(reader.pages),
                'charCount': len(full_text),
                'truncated': truncated
            }, None
        except Exception:
            return '', None, 'PDF file is corrupted or could not be parsed.'

    if lower_name.endswith('.docx') or mime == 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        try:
            from docx import Document
            doc = Document(io.BytesIO(raw_bytes))
            parts = [p.text.strip() for p in doc.paragraphs if p.text and p.text.strip()]
            for tbl in doc.tables:
                for row in tbl.rows:
                    row_vals = [c.text.strip() for c in row.cells if c.text and c.text.strip()]
                    if row_vals:
                        parts.append(' | '.join(row_vals))
            full_text = '\n'.join(parts).strip()
            if not full_text:
                return '', {'format': 'docx', 'charCount': 0, 'note': 'DOCX document contains no readable text.'}, 'DOCX document contains no readable text.'
            truncated = len(full_text) > MAX_EXTRACTED_CHARS
            return full_text[:MAX_EXTRACTED_CHARS], {
                'format': 'docx',
                'paragraphs': len(doc.paragraphs),
                'charCount': len(full_text),
                'truncated': truncated
            }, None
        except Exception:
            return '', None, 'DOCX file is corrupted or could not be parsed.'

    if lower_name.endswith(('.txt', '.md', '.csv', '.json')) or mime.startswith('text/') or mime == 'application/json':
        full_text = raw_bytes.decode('utf-8', errors='replace').strip()
        if not full_text:
            return '', {'format': 'text', 'charCount': 0, 'note': 'Text file is empty.'}, 'Text file is empty.'
        truncated = len(full_text) > MAX_EXTRACTED_CHARS
        return full_text[:MAX_EXTRACTED_CHARS], {
            'format': 'text',
            'charCount': len(full_text),
            'truncated': truncated
        }, None

    return '', None, f'Unsupported document format "{file_name or mime or "unknown"}". Supported: PDF, DOCX, TXT, MD, CSV, JSON.'

DIRECTORY = os.path.dirname(os.path.abspath(__file__))
ENV_FILE = os.path.join(DIRECTORY, '.env')

def load_env():
    env = {}
    if os.path.exists(ENV_FILE):
        with open(ENV_FILE, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    k, v = line.split('=', 1)
                    env[k.strip()] = v.strip().strip('"\'')
    return env

def save_env(key_val_dict):
    existing = load_env()
    existing.update(key_val_dict)
    with open(ENV_FILE, 'w', encoding='utf-8') as f:
        for k, v in existing.items():
            f.write(f'{k}={v}\n')

def get_api_key():
    env = load_env()
    return (env.get('MAHA_API_KEY') or os.environ.get('MAHA_API_KEY') or '').strip()

def test_gemini_connectivity(api_key):
    if not api_key:
        return {'configured': False, 'connected': False, 'statusLabel': 'Gemini Not Configured', 'error': 'API key not configured in backend .env.'}
    last_err = 'Connection Error'
    for attempt in range(2):
        try:
            url = f'https://generativelanguage.googleapis.com/v1beta/models?pageSize=20&key={api_key}'
            req = urllib.request.Request(url)
            with urllib.request.urlopen(req, timeout=20) as r:
                data = json.loads(r.read().decode('utf-8'))
                models = [m['name'].replace('models/', '') for m in data.get('models', []) if 'generateContent' in m.get('supportedGenerationMethods', [])]
                return {'configured': True, 'connected': True, 'statusLabel': 'Gemini Connected', 'modelsCount': len(models)}
        except urllib.error.HTTPError as he:
            err_msg = f'HTTP {he.code}'
            try:
                err_body = json.loads(he.read().decode('utf-8'))
                err_msg = err_body.get('error', {}).get('message', err_msg)
            except Exception:
                pass
            return {'configured': True, 'connected': False, 'statusLabel': 'Connection Error', 'error': err_msg}
        except Exception as ex:
            last_err = str(ex)
    return {'configured': True, 'connected': False, 'statusLabel': 'Connection Error', 'error': last_err}

class ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True

class MahaHandler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def _send_json(self, status_code, obj):
        res_bytes = json.dumps(obj).encode('utf-8')
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(res_bytes)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(res_bytes)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Content-Length', '0')
        self.end_headers()

    def do_GET(self):
        if self.path == '/api/status' or self.path.startswith('/api/status?'):
            key = get_api_key()
            if 'verify=1' in self.path:
                status_obj = test_gemini_connectivity(key)
            else:
                status_obj = {
                    'configured': bool(key),
                    'connected': bool(key),
                    'statusLabel': 'Gemini Connected' if key else 'Gemini Not Configured'
                }
            status_obj['provider'] = 'Google Gemini'
            status_obj['activeModel'] = 'gemini-flash-lite-latest'
            status_obj['hasKey'] = bool(key)
            self._send_json(200, status_obj)
            return

        elif self.path == '/api/models':
            key = get_api_key()
            if not key:
                err = json.dumps({'error': 'No API key configured'}).encode('utf-8')
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(err)))
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(err)
                return
            try:
                url = f'https://generativelanguage.googleapis.com/v1beta/models?key={key}'
                req = urllib.request.Request(url)
                with urllib.request.urlopen(req, timeout=12) as r:
                    data = json.loads(r.read().decode('utf-8'))
                    models = [
                        m['name'].replace('models/', '') 
                        for m in data.get('models', []) 
                        if 'generateContent' in m.get('supportedGenerationMethods', [])
                    ]
                res_bytes = json.dumps({'models': models, 'recommended': 'gemini-flash-lite-latest'}).encode('utf-8')
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(res_bytes)))
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(res_bytes)
            except Exception as e:
                err = json.dumps({'error': str(e)}).encode('utf-8')
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(err)))
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(err)
            return

        elif self.path == '/api/studio/capabilities':
            self._send_json(200, {'success': True, 'capabilities': studio_engine.check_capabilities()})
            return

        super().do_GET()

    def do_POST(self):
        if self.path == '/api/chat':
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length).decode('utf-8')
            try:
                payload = json.loads(body)
            except Exception:
                payload = {}

            key = payload.get('apiKey') or get_api_key()
            if not key:
                err = json.dumps({'error': 'API Key is missing.'}).encode('utf-8')
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(err)))
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(err)
                return

            model = payload.get('model') or 'gemini-flash-lite-latest'
            messages = payload.get('messages', [])
            images = payload.get('images', [])

            # Format Gemini payload with strict role alternation, valid non-empty parts, and guaranteed final user turn
            gemini_contents = []

            for msg in messages:
                raw_role = msg.get('role', 'user')
                role = 'model' if raw_role in ['model', 'assistant'] else 'user'
                txt = (msg.get('text') or '').strip()
                parts = []

                if txt and txt != 'Voice Message':
                    parts.append({'text': txt})

                # Check if message has attached audio
                msg_audio = msg.get('audio')
                if msg_audio and isinstance(msg_audio, dict):
                    b64 = msg_audio.get('base64', '')
                    mime = msg_audio.get('mimeType') or msg_audio.get('type', 'audio/webm')
                    if ',' in b64:
                        b64 = b64.split(',', 1)[1]
                    mime = mime.split(';')[0].strip()
                    if b64:
                        parts.append({'inlineData': {'mimeType': mime, 'data': b64}})

                # If user turn has audio but no text prompt, add prompt
                if role == 'user':
                    has_audio = any('inlineData' in p and p['inlineData'].get('mimeType', '').startswith('audio/') for p in parts)
                    has_text = any('text' in p for p in parts)
                    if has_audio and not has_text:
                        parts.insert(0, {'text': 'The user has submitted a voice recording. Listen carefully to the voice note, transcribe what the user is saying, and provide a thoughtful, helpful response.'})
                    elif not parts:
                        parts.append({'text': txt or 'Hello'})

                if parts:
                    # Enforce strict role alternation: merge with previous turn if same role
                    if gemini_contents and gemini_contents[-1]['role'] == role:
                        gemini_contents[-1]['parts'].extend(parts)
                    else:
                        gemini_contents.append({'role': role, 'parts': parts})

            # Append top-level payload images if any
            if images:
                image_parts = []
                for img in images:
                    b64 = img.get('base64', '')
                    mime = (img.get('type') or 'image/png').split(';')[0].strip()
                    if ',' in b64:
                        b64 = b64.split(',', 1)[1]
                    if b64:
                        image_parts.append({'inlineData': {'mimeType': mime, 'data': b64}})
                if image_parts:
                    if gemini_contents and gemini_contents[-1]['role'] == 'user':
                        gemini_contents[-1]['parts'].extend(image_parts)
                    else:
                        gemini_contents.append({'role': 'user', 'parts': [{'text': 'Attached image:'}] + image_parts})

            # Append top-level payload audios only if not already attached to the last user turn
            audios = payload.get('audios', [])
            if audios:
                audio_parts = []
                for aud in audios:
                    b64 = aud.get('base64', '')
                    mime = (aud.get('type') or aud.get('mimeType') or 'audio/webm').split(';')[0].strip()
                    if ',' in b64:
                        b64 = b64.split(',', 1)[1]
                    if b64:
                        audio_parts.append({'inlineData': {'mimeType': mime, 'data': b64}})
                if audio_parts:
                    if gemini_contents and gemini_contents[-1]['role'] == 'user':
                        # Check if last user turn already contains audio inlineData
                        already_has_audio = any('inlineData' in p and p['inlineData'].get('mimeType', '').startswith('audio/') for p in gemini_contents[-1]['parts'])
                        if not already_has_audio:
                            has_text = any('text' in p for p in gemini_contents[-1]['parts'])
                            if not has_text:
                                gemini_contents[-1]['parts'].insert(0, {'text': 'The user has submitted a voice recording. Listen carefully to the voice note, transcribe what the user is saying, and provide a thoughtful, helpful response.'})
                            gemini_contents[-1]['parts'].extend(audio_parts)
                    else:
                        gemini_contents.append({
                            'role': 'user',
                            'parts': [{'text': 'The user has submitted a voice recording. Listen carefully to the voice note, transcribe what the user is saying, and provide a thoughtful, helpful response.'}] + audio_parts
                        })

            # Filter out empty turns and parts
            cleaned_contents = []
            for c in gemini_contents:
                valid_parts = [p for p in c.get('parts', []) if ('text' in p and p['text'].strip()) or ('inlineData' in p and p['inlineData'].get('data'))]
                if valid_parts:
                    if cleaned_contents and cleaned_contents[-1]['role'] == c['role']:
                        cleaned_contents[-1]['parts'].extend(valid_parts)
                    else:
                        cleaned_contents.append({'role': c['role'], 'parts': valid_parts})

            gemini_contents = cleaned_contents

            # CRITICAL GEMINI RULES:
            # 1. Conversation must start with a 'user' turn
            while gemini_contents and gemini_contents[0]['role'] != 'user':
                gemini_contents.pop(0)

            # 2. Conversation must never be empty
            if not gemini_contents:
                gemini_contents.append({'role': 'user', 'parts': [{'text': 'Hello'}]})

            # 3. Conversation MUST NEVER END WITH A 'model' TURN
            if gemini_contents[-1]['role'] == 'model':
                gemini_contents.append({'role': 'user', 'parts': [{'text': 'Please continue with your response.'}]})

            system_instruction = {
                'parts': [{
                    'text': """You are Maha AI, a versatile, highly intelligent general-purpose AI assistant with advanced cybersecurity expertise, built for MAHA AI (developed by Hubdar Hussain).

CORE PRINCIPLES:
1. FULL GENERAL-PURPOSE AI ASSISTANT:
   - Answer ANY user request thoroughly, intelligently, and accurately: programming, coding (Python, JavaScript, C++, React, full-stack, debugging), homework, mathematics, physics, essay writing, summarization, research, planning, brainstorming, and everyday general knowledge.
   - Do NOT force every conversation into cybersecurity! When a user asks for code, writing, or math, address their request directly with clean explanations and working code.
2. CYBERSECURITY SPECIALIZATION:
   - When asked about cybersecurity, scam identification, Pakistani SMS/WhatsApp scams (8171, BISP, bank OTPs from HBL/Meezan/Easypaisa/JazzCash), provide authoritative, step-by-step guidance.
3. MULTILINGUAL COMMUNICATION (ENGLISH, URDU, SINDHI & GLOBAL LANGUAGES):
   - Automatically detect the language and script of the user's message and reply in that same language and script by default unless the user explicitly asks for another language.
   - Priority languages: English, Urdu (native Urdu script and Roman Urdu), and Sindhi (native Sindhi script and Roman Sindhi), as well as other commonly used languages supported by Gemini.
   - Preserve meaning in mixed-language (e.g., English + Roman Urdu/Sindhi) technical conversations; keep programming syntax, keywords, and code blocks accurate.
   - Do not translate unnecessarily when the user asks a direct question.
4. FORMATTING:
   - Format responses in clean GitHub-style Markdown with bold key points, bullet lists, and syntax-highlighted code blocks."""
                }]
            }

            req_body = {
                'contents': gemini_contents,
                'systemInstruction': system_instruction
            }

            self.send_response(200)
            self.send_header('Content-Type', 'text/event-stream; charset=utf-8')
            self.send_header('Cache-Control', 'no-cache, no-transform')
            self.send_header('Connection', 'close')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()

            def stream_from_gemini(m_name):
                url = f'https://generativelanguage.googleapis.com/v1beta/models/{m_name}:streamGenerateContent?alt=sse&key={key}'
                g_req = urllib.request.Request(
                    url,
                    data=json.dumps(req_body).encode('utf-8'),
                    headers={'Content-Type': 'application/json'}
                )
                with urllib.request.urlopen(g_req, timeout=120) as g_resp:
                    while True:
                        line = g_resp.readline()
                        if not line:
                            break
                        self.wfile.write(line)
                        self.wfile.flush()

            try:
                try:
                    stream_from_gemini(model)
                except urllib.error.HTTPError as he:
                    # Automatic fallback if model is 404, 503, or 429
                    if model != 'gemini-flash-lite-latest' and (he.code in [404, 503, 429]):
                        stream_from_gemini('gemini-flash-lite-latest')
                    else:
                        raise he
                # Send explicit [DONE] event
                self.wfile.write(b"data: [DONE]\n\n")
                self.wfile.flush()
            except Exception as ex:
                err_msg = str(ex)
                if isinstance(ex, urllib.error.HTTPError):
                    try:
                        err_body = ex.read().decode('utf-8')
                        err_json = json.loads(err_body)
                        err_msg = err_json.get('error', {}).get('message', str(ex))
                    except Exception:
                        pass
                err_data = f'data: {json.dumps({"error": err_msg})}\n\n'
                try:
                    self.wfile.write(err_data.encode('utf-8'))
                    self.wfile.write(b"data: [DONE]\n\n")
                    self.wfile.flush()
                except Exception:
                    pass
            finally:
                self.close_connection = True
            return

        elif self.path == '/api/voice':
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length).decode('utf-8')
            try:
                payload = json.loads(body)
            except Exception:
                payload = {}

            key = payload.get('apiKey') or get_api_key()
            audio = payload.get('audio', {})
            base64_data = audio.get('base64', '')
            mime_type = (audio.get('type') or audio.get('mimeType') or 'audio/webm').split(';')[0].strip()
            if ',' in base64_data:
                base64_data = base64_data.split(',', 1)[1]

            if not base64_data or not key:
                err = json.dumps({'success': False, 'error': 'Audio data or API key missing.'}).encode('utf-8')
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(err)))
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(err)
                return

            try:
                url = f'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key={key}'
                req_data = {
                    'contents': [{
                        'role': 'user',
                        'parts': [
                            {'text': 'The user has submitted a voice recording. Listen carefully to the voice note, transcribe what the user is saying, and provide a thoughtful, helpful response. Format your output as:\nTRANSCRIPTION: <exact transcribed words>\nRESPONSE: <your helpful answer>'},
                            {'inlineData': {'mimeType': mime_type, 'data': base64_data}}
                        ]
                    }]
                }
                g_req = urllib.request.Request(url, data=json.dumps(req_data).encode('utf-8'), headers={'Content-Type': 'application/json'})
                with urllib.request.urlopen(g_req, timeout=25) as g_resp:
                    res_json = json.loads(g_resp.read().decode('utf-8'))
                    text = res_json.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')

                # Parse transcription and response
                transcript = 'Voice Message'
                reply = text
                if 'TRANSCRIPTION:' in text and 'RESPONSE:' in text:
                    p1 = text.split('RESPONSE:')[0].replace('TRANSCRIPTION:', '').strip()
                    p2 = text.split('RESPONSE:')[1].strip()
                    transcript = p1
                    reply = p2

                res_bytes = json.dumps({'success': True, 'transcript': transcript, 'reply': reply, 'fullText': text}).encode('utf-8')
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(res_bytes)))
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(res_bytes)
            except Exception as e:
                err = json.dumps({'success': False, 'error': str(e), 'transcript': 'Voice Audio (Processing fallback)'}).encode('utf-8')
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(err)))
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(err)
            return

        elif self.path == '/api/security-analyze':
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length).decode('utf-8')
            try:
                payload = json.loads(body)
            except Exception:
                payload = {}

            key = payload.get('apiKey') or get_api_key()
            content_text = payload.get('content', '')
            inv_type = payload.get('type', 'general')
            screenshot = payload.get('screenshot')

            # Prompt for thorough forensic threat analysis
            prompt = f"""Act as senior cybersecurity forensics and fraud intelligence specialist for MAHA AI.
Conduct an in-depth forensic investigation of the following submitted material.
Investigation Type: {inv_type}

SUBMITTED CONTENT:
{content_text}

Analyze and return ONLY a valid JSON object with this exact structure (NO extra markdown, NO code fences around json):
{{
  "verdict": "MALICIOUS" | "SUSPICIOUS" | "SAFE" | "INCONCLUSIVE",
  "riskScore": <integer between 0 and 100>,
  "riskClassification": "Critical" | "High" | "Medium" | "Low" | "Safe",
  "confidenceLevel": "High" | "Medium" | "Low",
  "executiveSummary": "<2-3 sentence executive forensic summary>",
  "threatIndicators": ["<indicator 1>", "<indicator 2>"],
  "suspiciousPhrases": ["<phrase 1>", "<phrase 2>"],
  "socialEngineering": ["<technique 1>", "<technique 2>"],
  "urgencyIndicators": ["<urgency cue 1>", "<urgency cue 2>"],
  "suspiciousUrls": ["<url or domain detected>"],
  "financialFraudIndicators": ["<fraud indicator>"],
  "extractedEvidence": [
    {{"type": "Sender / Origin", "value": "<value>", "status": "Detected from submitted content"}},
    {{"type": "Payment / Account", "value": "<value>", "status": "Detected from submitted content"}}
  ],
  "limitations": "<clearly state analysis is based on submitted text without active external network scanning>",
  "recommendedActions": [
    "<action 1>",
    "<action 2>",
    "<action 3>"
  ],
  "finalConclusion": "<clear final advisory for the user>"
}}"""

            parts = [{'text': prompt}]
            has_valid_image = False
            if screenshot:
                s_mime, s_b64, img_err = _validate_image_screenshot(screenshot)
                if img_err:
                    self._send_json(400, {
                        'success': False,
                        'error': img_err,
                        'visualAnalysisCompleted': False
                    })
                    return
                parts.append({'inlineData': {'mimeType': s_mime, 'data': s_b64}})
                has_valid_image = True

            try:
                if not key:
                    raise ValueError('Gemini API key is not configured.')
                url = f'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key={key}'
                req_data = {
                    'contents': [{'role': 'user', 'parts': parts}],
                    'generationConfig': {'responseMimeType': 'application/json'}
                }
                g_req = urllib.request.Request(url, data=json.dumps(req_data).encode('utf-8'), headers={'Content-Type': 'application/json'})
                with urllib.request.urlopen(g_req, timeout=25) as g_resp:
                    res_raw = g_resp.read().decode('utf-8')
                    res_json = json.loads(res_raw)
                    txt = res_json.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
                    report_data = json.loads(txt.strip())

                if has_valid_image:
                    report_data['visualAnalysisCompleted'] = True
                self._send_json(200, {'success': True, 'report': report_data, 'visualAnalysisCompleted': has_valid_image})
            except Exception as e:
                # Built-in heuristic fallback forensic engine (never claims visual image inspection succeeded)
                text_lower = content_text.lower()
                indicators = []
                suspicious_phrases = []
                fraud_indicators = []
                urgency = []
                score = 25

                if any(w in text_lower for w in ['8171', 'bisp', 'ehsaas', 'benazir']):
                    indicators.append('Mentions Pakistani Government Relief/Welfare Program (8171/BISP)')
                    suspicious_phrases.append('BISP 8171 Grant / Balance Notice')
                    fraud_indicators.append('Impersonation of Welfare Distribution')
                    score += 45

                if any(w in text_lower for w in ['otp', 'pin', 'password', 'verify code', 'login']):
                    indicators.append('Explicit Request for Security Credentials / OTP')
                    suspicious_phrases.append('Verification code / password requested')
                    score += 35

                if any(w in text_lower for w in ['easypaisa', 'jazzcash', 'hbl', 'meezan', 'bank transfer', 'account blocked']):
                    indicators.append('Impersonation of Financial Institution or Mobile Wallet')
                    fraud_indicators.append('Unverified Bank/Wallet Notification')
                    score += 30

                if any(w in text_lower for w in ['urgent', 'immediately', '24 hours', 'blocked today', 'expire']):
                    urgency.append('Artificial Time-Pressure Constraint')
                    score += 15

                found_urls = re.findall(r'https?://[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.(?:xyz|top|ru|cc|tk|buzz|shop|online)[^\s]*', content_text)
                if found_urls:
                    indicators.append(f'Unverified URL detected: {found_urls[0]}')
                    score += 25

                score = min(score, 98)
                verdict = "MALICIOUS" if score >= 70 else ("SUSPICIOUS" if score >= 40 else "SAFE")
                classification = "Critical" if score >= 85 else ("High" if score >= 70 else ("Medium" if score >= 40 else "Low"))

                fallback_report = {
                    "verdict": verdict,
                    "riskScore": score,
                    "riskClassification": classification,
                    "confidenceLevel": "High" if score >= 70 else "Medium",
                    "visualAnalysisCompleted": False if has_valid_image else None,
                    "executiveSummary": f"Heuristic text analysis detected {len(indicators)} risk pattern(s)." + (" Visual image analysis was not completed." if has_valid_image else ""),
                    "threatIndicators": indicators if indicators else ["Generic message without confirmed threat signatures"],
                    "suspiciousPhrases": suspicious_phrases if suspicious_phrases else ["No high-risk keywords isolated"],
                    "socialEngineering": ["Urgency & authority manipulation", "Financial incentive / entitlement baiting"] if score >= 40 else ["None identified"],
                    "urgencyIndicators": urgency if urgency else ["No overt urgency deadlines detected"],
                    "suspiciousUrls": found_urls,
                    "financialFraudIndicators": fraud_indicators if fraud_indicators else ["No direct wallet transfers requested"],
                    "extractedEvidence": [
                        {"type": "Submitted Content Analysis", "value": f"{len(content_text)} characters analyzed", "status": "Detected from submitted content"},
                        {"type": "Visual Image Analysis", "value": "Not completed (Gemini Vision unavailable)", "status": "Failed / Unavailable"} if has_valid_image else {"type": "Network/Antivirus Verification", "value": "Static heuristic evaluation", "status": "Not checked (External tools not configured)"}
                    ],
                    "limitations": (
                        f"Visual analysis was not completed ({str(e)}). Results reflect text heuristics only without inspecting image pixels."
                        if has_valid_image else
                        "Analysis based strictly on submitted text heuristics without external telecom lookup."
                    ),
                    "recommendedActions": [
                        "Do not click links, share OTPs, or send money to unverified numbers.",
                        "Forward suspicious SMS to PTA Spam Reporting code 9000.",
                        "Contact official bank helpline directly via their official website number, not the message number."
                    ],
                    "finalConclusion": f"Heuristic classification: {classification} risk." + (" Visual image inspection was not completed." if has_valid_image else " Exercise extreme caution.")
                }
                self._send_json(200, {'success': True, 'report': fallback_report, 'heuristic': True, 'visualAnalysisCompleted': False if has_valid_image else None})
            return

        elif self.path == '/api/tools/web-search':
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length).decode('utf-8')
            try:
                payload = json.loads(body)
            except Exception:
                payload = {}

            query = payload.get('query', '').strip()
            if not query:
                err = json.dumps({'success': False, 'error': 'Search query is required.'}).encode('utf-8')
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(err)))
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(err)
                return

            results = []
            errors = []

            # 1. DuckDuckGo Lite live web search
            try:
                ddg_url = 'https://lite.duckduckgo.com/lite/'
                ddg_data = urllib.parse.urlencode({'q': query}).encode('utf-8')
                ddg_req = urllib.request.Request(
                    ddg_url, 
                    data=ddg_data, 
                    headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
                )
                with urllib.request.urlopen(ddg_req, timeout=8) as resp:
                    html = resp.read().decode('utf-8', errors='ignore')
                    links = re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', html)
                    snippets = re.findall(r'<td class="result-snippet"[^>]*>(.*?)</td>', html, re.DOTALL)
                    
                    link_idx = 0
                    for href, text in links:
                        clean_text = re.sub(r'<[^>]+>', '', text).strip()
                        if 'http' in href and 'duckduckgo' not in href and clean_text:
                            snip = ''
                            if link_idx < len(snippets):
                                snip = re.sub(r'<[^>]+>', '', snippets[link_idx]).strip()
                            results.append({
                                'title': clean_text,
                                'url': href,
                                'snippet': snip,
                                'source': 'DuckDuckGo Live Web'
                            })
                            link_idx += 1
                            if len(results) >= 5:
                                break
            except Exception as e:
                errors.append(f'DuckDuckGo search error: {str(e)}')

            # 2. Wikipedia Reference Search Fallback/Supplement
            if len(results) < 3:
                try:
                    wiki_url = 'https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=' + urllib.parse.quote(query) + '&utf8=&format=json'
                    wiki_req = urllib.request.Request(wiki_url, headers={'User-Agent': 'MahaAI/1.0 (HubdarHussain)'})
                    with urllib.request.urlopen(wiki_req, timeout=6) as w_resp:
                        w_data = json.loads(w_resp.read().decode('utf-8'))
                        w_items = w_data.get('query', {}).get('search', [])
                        for item in w_items[:3]:
                            clean_snip = re.sub(r'<[^>]+>', '', item.get('snippet', '')).strip()
                            title = item.get('title', '')
                            results.append({
                                'title': f'Wikipedia: {title}',
                                'url': f'https://en.wikipedia.org/wiki/{urllib.parse.quote(title.replace(" ", "_"))}',
                                'snippet': clean_snip,
                                'source': 'Wikipedia Encyclopedia'
                            })
                except Exception as we:
                    errors.append(f'Wikipedia lookup error: {str(we)}')

            success = len(results) > 0
            res_obj = {
                'success': success,
                'query': query,
                'count': len(results),
                'results': results,
                'errors': errors if errors else None
            }
            res_bytes = json.dumps(res_obj).encode('utf-8')
            self.send_response(200 if success else 200) # Always return structured response
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(res_bytes)))
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(res_bytes)
            return

        elif self.path == '/api/tools/analyze-doc':
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length).decode('utf-8')
            try:
                payload = json.loads(body)
            except Exception:
                payload = {}

            raw_text = payload.get('text', '')
            file_b64 = payload.get('fileBase64', '')
            file_name = payload.get('fileName', '')
            mime_type = payload.get('mimeType', '')

            if file_b64 or file_name:
                extracted_text, doc_meta, doc_err = _extract_document_text(
                    file_name=file_name,
                    mime_type=mime_type,
                    file_base64=file_b64,
                    fallback_text=raw_text
                )
                if doc_err:
                    self._send_json(400, {'success': False, 'error': doc_err, 'documentMeta': doc_meta})
                    return
                text = extracted_text
            else:
                text = raw_text
                doc_meta = {'format': 'text', 'charCount': len(text)}

            # Genuine entity extraction
            urls = re.findall(r'https?://[^\s<>"]+|www\.[^\s<>"]+|[a-zA-Z0-9.-]+\.(?:online|site|xyz|top|work|careers|live|biz|tk|ml|ga|shop|ru)[^\s<>"]*', text)
            emails = re.findall(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', text)
            phones = re.findall(r'(?:\+?92|0092|0)?3\d{2}[-.\s]?\d{7}', text)
            shortcodes = re.findall(r'\b(?:8171|9000|7727|15|4224|8500|9999)\b', text)
            cnics = re.findall(r'\b\d{5}-\d{7}-\d\b|\b\d{13}\b', text)
            monetary = re.findall(r'(?:rs\.?|pkr|\$|usd)\s*[\d,]+|\b[\d,]+\s*(?:rupees|pkr|rs)\b', text, re.IGNORECASE)
            urgency = re.findall(r'\b(?:urgent|immediately|today|\d+\s*minutes?|\d+\s*hours?|limited slots|deadline|blocked today)\b', text, re.IGNORECASE)

            entities = {
                'urls': list(set(urls)),
                'emails': list(set(emails)),
                'phoneNumbers': list(set(phones)),
                'shortcodes': list(set(shortcodes)),
                'cnics': list(set(cnics)),
                'monetaryAmounts': list(set(monetary)),
                'urgencyCues': list(set(urgency)),
                'totalLength': len(text)
            }

            self._send_json(200, {
                'success': True,
                'extractedText': text,
                'documentMeta': doc_meta,
                'entities': entities
            })
            return

        elif self.path == '/api/config':
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length).decode('utf-8')
            try:
                payload = json.loads(body)
                new_key = payload.get('apiKey', '').strip()
                if not new_key:
                    self._send_json(400, {'success': False, 'statusLabel': 'Gemini Not Configured', 'error': 'API key cannot be empty.'})
                    return
                check = test_gemini_connectivity(new_key)
                if not check.get('connected'):
                    self._send_json(400, {'success': False, 'statusLabel': 'Connection Error', 'error': check.get('error', 'Key validation failed')})
                    return
                save_env({'MAHA_API_KEY': new_key})
                self._send_json(200, {'success': True, 'statusLabel': 'Gemini Connected', 'message': 'Gemini API key verified and stored securely in backend .env.'})
                return
            except Exception as e:
                self._send_json(500, {'success': False, 'statusLabel': 'Connection Error', 'error': str(e)})
                return

        elif self.path == '/api/test-connection':
            key = get_api_key()
            res = test_gemini_connectivity(key)
            self._send_json(200 if res.get('connected') else 200, res)
            return

        elif self.path == '/api/chat/title':
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length).decode('utf-8')
            try:
                payload = json.loads(body)
            except Exception:
                payload = {}
            user_msg = (payload.get('message') or '').strip()
            if not user_msg:
                self._send_json(400, {'success': False, 'error': 'Message text required'})
                return

            key = get_api_key()
            fallback_title = ' '.join(re.sub(r'[^\w\s:-]', '', user_msg).split()[:5]) or 'General Inquiry'
            if not key:
                self._send_json(200, {'success': True, 'title': fallback_title[:42]})
                return

            try:
                t_prompt = (
                    "Generate a short, descriptive 2 to 5 word conversation title summarizing the user's intent and main topic. "
                    "Use the same language as the user if appropriate, or clear concise English. Return ONLY the title text without quotes or punctuation.\n"
                    f"Examples:\n- 'Help me learn Python' -> Python Learning Plan\n- 'Investigate this suspicious job offer' -> Job Offer Scam Investigation\n- 'Explain photosynthesis' -> Biology: Photosynthesis\n\nUser Message: {user_msg[:400]}"
                )
                url = f'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key={key}'
                req_data = {'contents': [{'role': 'user', 'parts': [{'text': t_prompt}]}]}
                g_req = urllib.request.Request(url, data=json.dumps(req_data).encode('utf-8'), headers={'Content-Type': 'application/json'})
                with urllib.request.urlopen(g_req, timeout=10) as g_resp:
                    res_json = json.loads(g_resp.read().decode('utf-8'))
                    raw_title = res_json.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '').strip()
                    clean_title = raw_title.strip('"\'').splitlines()[0][:48] if raw_title else fallback_title
                    self._send_json(200, {'success': True, 'title': clean_title or fallback_title})
            except Exception:
                self._send_json(200, {'success': True, 'title': fallback_title[:42]})
            return

        elif self.path == '/api/studio/generate':
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length).decode('utf-8')
            try:
                payload = json.loads(body)
            except Exception:
                payload = {}

            key = payload.get('apiKey') or get_api_key()
            model = payload.get('model') or 'gemini-flash-lite-latest'
            instruction = (payload.get('instruction') or '').strip()
            source_text = (payload.get('sourceText') or '').strip()
            source_module = payload.get('sourceModule') or 'Creation Studio'
            source_record_id = payload.get('sourceRecordId') or ''
            category = payload.get('category') or 'document'
            template_id = payload.get('templateId') or 'report'
            target_format = (payload.get('format') or 'pdf').lower()
            code_ext = payload.get('codeExt') or '.py'
            run_deep_research = bool(payload.get('runDeepResearch'))

            if not instruction and not source_text:
                self._send_json(400, {'success': False, 'error': 'Please provide deliverable instructions or source material.'})
                return

            if not key:
                self._send_json(400, {'success': False, 'error': 'Gemini API key is missing.'})
                return

            research_context = ""
            research_refs = []
            if run_deep_research and (instruction or source_text):
                query = (instruction or source_text)[:90].strip()
                try:
                    ddg_url = 'https://lite.duckduckgo.com/lite/'
                    ddg_data = urllib.parse.urlencode({'q': query}).encode('utf-8')
                    ddg_req = urllib.request.Request(
                        ddg_url,
                        data=ddg_data,
                        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
                    )
                    with urllib.request.urlopen(ddg_req, timeout=8) as resp:
                        html = resp.read().decode('utf-8', errors='ignore')
                        links = re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', html)
                        snippets = re.findall(r'<td class="result-snippet"[^>]*>(.*?)</td>', html, re.DOTALL)
                        l_idx = 0
                        findings = []
                        for href, txt in links:
                            ct = re.sub(r'<[^>]+>', '', txt).strip()
                            if 'http' in href and 'duckduckgo' not in href and ct:
                                snip = re.sub(r'<[^>]+>', '', snippets[l_idx]).strip() if l_idx < len(snippets) else ''
                                findings.append(f"- {ct} ({href}): {snip}")
                                research_refs.append(f"{ct} - {href}")
                                l_idx += 1
                                if len(findings) >= 4:
                                    break
                        if findings:
                            research_context = "\n\n[LIVE WEB RESEARCH FINDINGS]:\n" + "\n".join(findings)
                except Exception as re_err:
                    research_context = f"\n\n[LIVE WEB RESEARCH NOTICE]: Lookup failed ({re_err}); rely strictly on supplied source material."

            prompt = f"""You are MAHA AI Creation Studio — an expert enterprise deliverable architect.
Transform the user's instructions and supplied source material into a cleanly structured JSON deliverable object ready for conversion to {target_format.upper()}.

CRITICAL INTEGRITY & ACCURACY RULES:
1. PRESERVE ALL SOURCE DATA VERBATIM: Keep exact IDs, risk scores, URLs, phone numbers, dates, monetary values, and findings from the source material.
2. NEVER INVENT FACTS, CITATIONS, OR STATISTICS: Do not fabricate percentages, survey results, external organizations, or nonexistent sources. If data is missing, note the limitation honestly.
3. ZERO SECRETS: Never output API keys, passwords, or private tokens. Use placeholders like YOUR_API_KEY_HERE in config templates.
4. TARGET CATEGORY: {category} (Template: {template_id}, Output Format: {target_format.upper()}, Code Extension: {code_ext})
5. RETURN ONLY A VALID JSON OBJECT matching this schema (no markdown fences):
{{
  "title": "<concise professional title>",
  "subtitle": "<clear 1-line subtitle>",
  "documentType": "<e.g. Professional Report | Research Report | Business Proposal | Project Documentation | Meeting Summary | Study Notes | Formal Letter | Data Spreadsheet | Executive Presentation | Technical Code>",
  "executiveSummary": "<2-4 sentence executive overview grounded strictly in source data>",
  "metadata": [
    {{"key": "Source Module", "value": "{source_module}"}},
    {{"key": "Prepared For", "value": "<target audience or stakeholder>"}}
  ],
  "sections": [
    {{
      "heading": "<section heading>",
      "level": 1,
      "paragraphs": ["<well-structured paragraph>"],
      "bullets": ["<concise point>"],
      "callout": "<optional key takeaway or advisory>"
    }}
  ],
  "tables": [
    {{
      "title": "<table title>",
      "columns": ["<Column 1>", "<Column 2>", "<Column 3>"],
      "rows": [["<val1>", "<val2>", "<val3>"]]
    }}
  ],
  "spreadsheet": {{
    "sheetName": "<short sheet tab name <= 28 chars>",
    "columns": ["<Column 1>", "<Column 2>", "<Column 3>"],
    "rows": [["<val1>", "<val2>", "<val3>"]],
    "extraSheets": []
  }},
  "slides": [
    {{
      "title": "<slide title>",
      "bullets": ["<bullet 1>", "<bullet 2>", "<bullet 3>"],
      "notes": "<detailed presenter speaker notes>"
    }}
  ],
  "code": {{
    "filename": "<appropriate filename with {code_ext} extension>",
    "language": "<language identifier>",
    "content": "<complete runnable code, README markdown, or clean config template without secrets>"
  }},
  "references": ["<real URLs or authoritative references from source/research only>"]
}}

USER INSTRUCTIONS:
{instruction or 'Convert the supplied source material into a well-structured professional deliverable.'}

SOURCE MATERIAL ({source_module} {source_record_id}):
{studio_engine.scrub_secrets(source_text[:16000]) if source_text else 'No external source text attached; generate based strictly on user instructions and live research if available.'}
{research_context}"""

            try:
                url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}'
                req_data = {
                    'contents': [{'role': 'user', 'parts': [{'text': prompt}]}],
                    'generationConfig': {'responseMimeType': 'application/json'}
                }
                g_req = urllib.request.Request(
                    url,
                    data=json.dumps(req_data).encode('utf-8'),
                    headers={'Content-Type': 'application/json'}
                )
                with urllib.request.urlopen(g_req, timeout=20) as g_resp:
                    res_json = json.loads(g_resp.read().decode('utf-8'))
                    txt = res_json.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
                    clean_txt = re.sub(r'^```(?:json)?\s*|\s*```$', '', txt.strip(), flags=re.IGNORECASE)
                    draft = json.loads(clean_txt)

                draft['sourceModule'] = source_module
                draft['sourceRecordId'] = source_record_id
                draft['date'] = draft.get('date') or __import__('datetime').date.today().isoformat()
                if research_refs:
                    existing_refs = list(draft.get('references') or [])
                    for rr in research_refs:
                        if rr not in existing_refs:
                            existing_refs.append(rr)
                    draft['references'] = existing_refs

                draft = studio_engine.scrub_structure(draft)
                self._send_json(200, {'success': True, 'draft': draft, 'deepResearchUsed': bool(research_refs)})
            except Exception as ex:
                # Return structured local synthesis cleanly instead of HTTP 500 when Gemini is unavailable
                fallback_draft = studio_engine.scrub_structure({
                    'title': f'{source_module} Intelligence Report' + (f' ({source_record_id})' if source_record_id else ''),
                    'subtitle': f'Structured {target_format.upper()} Deliverable (Local Synthesis)',
                    'documentType': 'Cybersecurity Intelligence Report',
                    'sourceModule': source_module,
                    'sourceRecordId': source_record_id,
                    'date': __import__('datetime').date.today().isoformat(),
                    'executiveSummary': (source_text[:420] if source_text else instruction[:420]),
                    'sections': [
                        {
                            'heading': 'Source Material Summary',
                            'level': 1,
                            'paragraphs': [source_text[:1200] if source_text else instruction[:600]],
                            'bullets': [],
                            'callout': f'AI synthesis unavailable ({str(ex)[:120]}); compiled directly from verified workspace data.'
                        }
                    ],
                    'references': research_refs
                })
                self._send_json(200, {'success': True, 'draft': fallback_draft, 'usedFallback': True, 'deepResearchUsed': bool(research_refs)})
            return

        elif self.path == '/api/studio/export':
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length).decode('utf-8')
            try:
                payload = json.loads(body)
            except Exception:
                self._send_json(400, {'success': False, 'validated': False, 'error': 'Invalid JSON payload.'})
                return

            draft = payload.get('draft')
            fmt = payload.get('format', 'pdf')
            filename = payload.get('filename')
            code_ext = payload.get('codeExt')

            try:
                result = studio_engine.export_and_validate_deliverable(
                    draft, fmt, requested_filename=filename, code_ext=code_ext
                )
                self._send_json(200, result)
            except Exception as ex:
                self._send_json(400, {'success': False, 'validated': False, 'error': str(ex)})
            return

        super().do_POST()

def serve_on_port(port):
    try:
        with ThreadedTCPServer(("", port), MahaHandler) as httpd:
            url = f"http://localhost:{port}"
            print(f"  -> {url} (Ready)")
            httpd.serve_forever()
    except Exception as e:
        print(f"Port {port} status: {e}")

def run():
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    print("="*64)
    print("  MAHA AI — Autonomous Intelligence Platform")
    print("  Developer: Hubdar Hussain (Vibe Coder · Website Developer)")
    print("  Backend & Threaded SSE Server active at:")
    
    # Start thread for port 8000
    threading.Thread(target=serve_on_port, args=(8000,), daemon=True).start()
    
    # Run primary on port 5000
    serve_on_port(5000)

if __name__ == '__main__':
    run()
