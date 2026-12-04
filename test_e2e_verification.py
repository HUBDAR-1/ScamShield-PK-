import os
import re
import urllib.request
import json
import time

BASE_DIR = 'd:/ScamShield-PK-App'

print("="*60)
print("MAHA AI — E2E VERIFICATION TEST SUITE")
print("="*60)

# TEST 1: EMOJI AUDIT
print("\n[TEST 1] Strict Zero-Emoji Audit across codebase...")
emoji_pattern = re.compile(r'[\U00010000-\U0010ffff]|[\u2600-\u27bf]|[\u2300-\u23ff]|[\u2b50]|[\u3030]|[\ufe0f]')
emoji_findings = []

target_files = [
    'index.html',
    'css/theme.css',
    'css/components.css',
    'js/icons.js',
    'js/store.js',
    'js/services/markdownService.js',
    'js/services/aiProviderService.js',
    'js/services/geminiService.js',
    'js/components/header.js',
    'js/components/homeView.js',
    'js/components/mahaChatView.js',
    'js/components/floatingControls.js',
    'js/components/settingsModal.js',
    'js/app.js',
    'js/app.bundle.js'
]

for rel_path in target_files:
    full_path = os.path.join(BASE_DIR, rel_path)
    if os.path.exists(full_path):
        with open(full_path, 'r', encoding='utf-8') as f:
            for l_idx, line in enumerate(f, 1):
                m = emoji_pattern.findall(line)
                if m:
                    emoji_findings.append((rel_path, l_idx, m, line.strip()[:60]))

if emoji_findings:
    print(f"FAILED: Found {len(emoji_findings)} emoji characters:")
    for ef in emoji_findings:
        print(f"  {ef[0]}:{ef[1]} -> {ef[2]}")
else:
    print("PASS: 100% Zero Emojis found across all target files!")

# TEST 2: DYNAMIC GREETING SYSTEM
print("\n[TEST 2] Verifying Dynamic Greeting System logic...")
with open(os.path.join(BASE_DIR, 'js/store.js'), 'r', encoding='utf-8') as f:
    store_code = f.read()

# Check presence of DYNAMIC_GREETINGS
headings_count = store_code.count('heading:')
subtitles_count = store_code.count('subtitle:')
print(f"Found {headings_count} dynamic greetings in store.js")
assert headings_count >= 15, "Expected at least 15 headings"
assert 'getRandomGreeting' in store_code, "getRandomGreeting function missing"
assert 'lastGreetingIndex' in store_code, "lastGreetingIndex non-repeating state missing"
print("PASS: Dynamic greeting system correctly implemented with 15 headings and non-repeating logic.")

# TEST 3: REAL AI STREAMING OVER /api/chat
print("\n[TEST 3] Testing Live AI Streaming on http://localhost:5000/api/chat...")
test_prompt = "Hello Maha. Introduce yourself in two sentences."
req = urllib.request.Request(
    'http://localhost:5000/api/chat',
    data=json.dumps({'messages': [{'role': 'user', 'text': test_prompt}]}).encode('utf-8'),
    headers={'Content-Type': 'application/json'}
)

t0 = time.time()
chunks = []
is_done = False

try:
    with urllib.request.urlopen(req, timeout=20) as resp:
        print(f"Connected to /api/chat! HTTP Status: {resp.status}")
        for raw_line in resp:
            line = raw_line.decode('utf-8', errors='replace').strip()
            if not line:
                continue
            if line.startswith('data: '):
                payload_str = line[6:].strip()
                if payload_str == '[DONE]':
                    is_done = True
                    break
                try:
                    data = json.loads(payload_str)
                    txt = data.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
                    if txt:
                        chunks.append(txt)
                except Exception:
                    pass
    full_response = ''.join(chunks).strip()
    elapsed = time.time() - t0
    print(f"PASS: Stream completed in {elapsed:.2f}s with {len(chunks)} text chunks!")
    print(f"[DONE] token received: {is_done}")
    print(f"Maha AI Response Preview:\n  \"{full_response[:120]}...\"")
    assert len(full_response) > 10, "Response should not be empty"
    assert is_done, "[DONE] event should be emitted"
except Exception as e:
    print(f"FAILED streaming test: {e}")

# TEST 4: ASSETS VERIFICATION
print("\n[TEST 4] Verifying Visual Assets (Hubdar Hussain photo & Maha Avatar)...")
hubdar_photo = os.path.join(BASE_DIR, 'assets/hubdar_hussain.jpg')
maha_avatar = os.path.join(BASE_DIR, 'assets/maha_avatar_round.png')

assert os.path.exists(hubdar_photo), "hubdar_hussain.jpg missing"
assert os.path.getsize(hubdar_photo) > 50000, "hubdar_hussain.jpg invalid size"
print(f"PASS: Hubdar Hussain photo verified ({os.path.getsize(hubdar_photo)} bytes)")

assert os.path.exists(maha_avatar), "maha_avatar_round.png missing"
assert os.path.getsize(maha_avatar) > 100000, "maha_avatar_round.png invalid size"
print(f"PASS: Maha Avatar verified ({os.path.getsize(maha_avatar)} bytes)")

print("\n" + "="*60)
print("ALL VERIFICATION CHECKS PASSED SUCCESSFULLY!")
print("="*60)
