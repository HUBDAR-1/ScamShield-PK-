/**
 * ScamShield PK - Pakistani Cyber Posture Survey
 * Team ShieldForge
 */
import { icon } from '../icons.js';
import { store } from '../store.js';

export const SURVEY_QUESTIONS = [
  {
    id: 'q1',
    text: '1. Have you ever received an SMS claiming cash from 8171 / BISP asking you to call a 03xx mobile number?',
    options: [
      { label: 'Never received such messages', score: 0 },
      { label: 'Received, but ignored and never called back', score: 10 },
      { label: 'Received and called back or replied via WhatsApp', score: 35 }
    ]
  },
  {
    id: 'q2',
    text: '2. Have you enabled Two-Step Verification (6-digit PIN) in your WhatsApp Account settings?',
    options: [
      { label: 'Yes, Two-Step Verification is active with email recovery', score: 0 },
      { label: 'Not sure / Never checked', score: 20 },
      { label: 'No, only standard SMS verification is enabled', score: 30 }
    ]
  },
  {
    id: 'q3',
    text: '3. If a caller claiming to be an Easypaisa / JazzCash / Bank officer asks for your 6-digit OTP, what do you do?',
    options: [
      { label: 'Never share it; banks never ask for OTPs or PINs', score: 0 },
      { label: 'Verify their identity first by asking for their badge ID', score: 25 },
      { label: 'Share it if they say my account will be permanently blocked', score: 40 }
    ]
  },
  {
    id: 'q4',
    text: '4. How do you verify links or online payment requests sent via WhatsApp or Facebook?',
    options: [
      { label: 'I type official URLs directly into browser instead of clicking links', score: 0 },
      { label: 'I check for green lock (HTTPS) only', score: 15 },
      { label: 'I click and enter login details if the page looks like Easypaisa/HBL', score: 35 }
    ]
  },
  {
    id: 'q5',
    text: '5. When installing apps on your smartphone, where do you download them from?',
    options: [
      { label: 'Strictly Google Play Store or Apple App Store', score: 0 },
      { label: 'Occasionally install APK files sent via WhatsApp or web links', score: 30 },
      { label: 'Frequently use modified / cracked APKs (e.g. GB WhatsApp)', score: 35 }
    ]
  },
  {
    id: 'q6',
    text: '6. Do you know where to report cybercrime or unauthorized transactions in Pakistan?',
    options: [
      { label: 'Yes (FIA NR3C Helpline 1991 & PTA Anti-Spam 4224)', score: 0 },
      { label: 'Vaguely know about FIA, but not specific helplines', score: 15 },
      { label: 'No knowledge of reporting mechanisms', score: 25 }
    ]
  }
];

export function renderSurveyView() {
  const state = store.getState();
  const answers = state.surveyAnswers || {};
  const result = state.surveyResult;

  return `
    <div class="container" style="max-width: 860px;">
      <div style="margin-bottom: 28px; text-align: center;">
        <span class="badge badge-safe" style="margin-bottom: 8px;">National Awareness Initiative</span>
        <h2>Personal Cyber Risk & Exposure Survey</h2>
        <p>Assess your vulnerability to Pakistani digital fraud, banking social engineering, and WhatsApp hijacking.</p>
      </div>

      <div class="card" style="margin-bottom: 24px;">
        <form id="cyber-survey-form">
          <div style="display: flex; flex-direction: column; gap: 24px;">
            ${SURVEY_QUESTIONS.map(q => `
              <div class="survey-question-block">
                <h4 style="font-size: 0.95rem; margin-bottom: 12px; color: var(--text-primary);">${q.text}</h4>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                  ${q.options.map((opt, optIdx) => {
                    const isChecked = answers[q.id] === optIdx;
                    return `
                      <label class="survey-option-label ${isChecked ? 'selected' : ''}">
                        <input 
                          type="radio" 
                          name="${q.id}" 
                          value="${optIdx}" 
                          ${isChecked ? 'checked' : ''}
                          required
                        />
                        <span>${opt.label}</span>
                      </label>
                    `;
                  }).join('')}
                </div>
              </div>
            `).join('')}
          </div>

          <div style="display: flex; justify-content: flex-end; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--border-subtle);">
            <button type="submit" class="btn btn-primary" style="padding: 12px 28px; font-size: 0.95rem;">
              Calculate Cyber Risk Score ${icon('arrowRight', 'icon', 16)}
            </button>
          </div>
        </form>
      </div>

      ${result ? renderSurveyResult(result) : ''}
    </div>
  `;
}

function renderSurveyResult(res) {
  return `
    <div class="verdict-box card-glow">
      <div class="verdict-header">
        <div>
          <span class="badge ${res.badgeClass}">Your Cyber Security Health</span>
          <h3 style="font-size: 1.35rem; margin-top: 6px;">${res.title}</h3>
          <p style="font-size: 0.875rem; margin-top: 4px;">${res.summary}</p>
        </div>
        <div class="verdict-score-ring ${res.scoreClass}">
          <span>${res.score}%</span>
          <span style="font-size: 0.6rem; text-transform: uppercase;">Exposure</span>
        </div>
      </div>

      <h4 style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 10px; text-transform: uppercase;">
        Personalized Security Roadmap:
      </h4>
      <ul style="padding-left: 20px; font-size: 0.875rem; display: flex; flex-direction: column; gap: 8px; margin-bottom: 20px;">
        ${res.recommendations.map(r => `<li>${r}</li>`).join('')}
      </ul>

      <div style="display: flex; gap: 10px;">
        <button class="btn btn-primary" id="consult-maha-from-survey-btn">
          ${icon('sparkles', 'icon', 16)} Discuss Defense with Maha AI
        </button>
        <button class="btn btn-secondary" id="retake-survey-btn">
          ${icon('rotateCcw', 'icon', 14)} Retake Survey
        </button>
      </div>
    </div>
  `;
}
