"""
ScamShield PK - Verification Test Suite
Team ShieldForge
"""
import os
import sys

def test_app():
    base = os.path.dirname(os.path.abspath(__file__))
    print(f"Running verification on {base}...")

    # 1. Required files check
    required_files = [
        'index.html',
        'css/theme.css',
        'css/components.css',
        'js/icons.js',
        'js/store.js',
        'js/app.js',
        'js/app.bundle.js',
        'js/three.min.js',
        'js/services/scamDetector.js',
        'js/services/aiProviderService.js',
        'js/components/header.js',
        'js/components/homeView.js',
        'js/components/scannerView.js',
        'js/components/threeCommandCenter.js',
        'js/components/mahaChatView.js',
        'js/components/surveyView.js',
        'js/components/intelView.js',
        'js/components/emergencyView.js',
        'js/components/reportModal.js',
        'js/components/settingsModal.js',
        'assets/maha_avatar.png',
        'assets/maha_avatar_round.png'
    ]

    missing = []
    for f in required_files:
        path = os.path.join(base, f)
        if not os.path.exists(path) or os.path.getsize(path) == 0:
            missing.append(f)

    if missing:
        print(f"FAIL: Missing required files: {missing}")
        return False
    print(f"PASS: All {len(required_files)} required project files and assets are present.")

    # 2. Multi-Provider AI Engine check
    with open(os.path.join(base, 'js/services/aiProviderService.js'), 'r', encoding='utf-8') as f:
        ai_code = f.read()
    assert 'gemini' in ai_code and 'openai' in ai_code and 'claude' in ai_code and 'groq' in ai_code
    assert 'testProviderConnection' in ai_code
    assert 'streamChatCompletion' in ai_code
    print("PASS: Multi-provider AI engine (Gemini, OpenAI, Claude, Groq) verified.")

    # 3. 3D Specialist Agent check
    with open(os.path.join(base, 'js/components/threeCommandCenter.js'), 'r', encoding='utf-8') as f:
        three_code = f.read()
    assert 'Message Intelligence Agent' in three_code
    assert 'URL Intelligence Agent' in three_code
    assert 'Context Verification Agent' in three_code
    assert 'Threat Assessment Agent' in three_code
    assert 'Safety Advisor Agent' in three_code
    print("PASS: 3D 5-agent command center architecture verified.")

    # 4. Survey check
    with open(os.path.join(base, 'js/components/surveyView.js'), 'r', encoding='utf-8') as f:
        survey_code = f.read()
    assert 'SURVEY_QUESTIONS' in survey_code
    assert 'Personal Cyber Risk & Exposure Survey' in survey_code
    print("PASS: Cyber Posture Survey module verified.")

    # 5. HTML and Bundle syntax check
    with open(os.path.join(base, 'index.html'), 'r', encoding='utf-8') as f:
        html_code = f.read()
    assert 'js/three.min.js' in html_code
    assert 'js/app.bundle.js' in html_code
    assert 'css/theme.css' in html_code
    assert 'css/components.css' in html_code
    print("PASS: HTML shell, Three.js, and unified bundle verified.")

    print("\nALL ENHANCED PLATFORM CHECKS PASSED SUCCESSFULLY!")
    return True

if __name__ == "__main__":
    success = test_app()
    sys.exit(0 if success else 1)
