/**
 * ScamShield PK - Scanner Component with 3D Command Center
 * Team ShieldForge
 */
import { icon } from '../icons.js';
import { renderThreeCommandCenter } from './threeCommandCenter.js';

export function renderScannerView(scanState = {}) {
  const verdict = scanState.verdictData;
  const currentMode = scanState.mode || 'text';

  return `
    <div class="container scanner-container">
      <div style="margin-bottom: 20px;">
        <h2>Threat Detection & Forensic Command Center</h2>
        <p>Inspect suspicious SMS, WhatsApp transcripts, URLs, and recruitment offers with 5-agent verification.</p>
      </div>

      <!-- 3D Specialist Agent Command Center -->
      ${renderThreeCommandCenter(scanState.agentStates || {})}

      <!-- Mode Switcher -->
      <div class="tab-nav">
        <button class="tab-btn ${currentMode === 'text' ? 'active' : ''}" data-scannermode="text">
          ${icon('fileText', 'icon', 16)} SMS & Message Analysis
        </button>
        <button class="tab-btn ${currentMode === 'url' ? 'active' : ''}" data-scannermode="url">
          ${icon('externalLink', 'icon', 16)} URL & Domain Analysis
        </button>
        <button class="tab-btn ${currentMode === 'screenshot' ? 'active' : ''}" data-scannermode="screenshot">
          ${icon('uploadCloud', 'icon', 16)} Screenshot OCR Upload
        </button>
      </div>

      <!-- Dedicated Input Section based on Mode -->
      <div class="card">
        ${renderModeInput(currentMode, scanState)}
      </div>

      ${verdict ? renderVerdictCard(verdict, scanState.inputText) : ''}
    </div>
  `;
}

function renderModeInput(mode, scanState) {
  if (mode === 'url') {
    return `
      <div style="margin-bottom: 12px;">
        <label style="font-weight: 700; font-size: 0.9rem; display: block; margin-bottom: 6px;">
          Enter Suspicious URL / Website Link:
        </label>
        <p style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 12px;">
          Inspects domain age, suspicious TLDs, and typosquatting without opening the link.
        </p>
        <div style="display: flex; gap: 10px;">
          <input 
            type="text" 
            id="scanner-url-input" 
            class="chat-input" 
            placeholder="http://easypaisa-bonus.xyz/claim or https://hbl-security.tk..." 
            value="${scanState.inputText || ''}"
          />
          <button class="btn btn-primary" id="run-forensic-scan-btn" style="padding: 10px 20px;">
            ${icon('search', 'icon', 16)} Inspect URL
          </button>
        </div>
      </div>
    `;
  }

  if (mode === 'screenshot') {
    return `
      <div style="margin-bottom: 12px;">
        <label style="font-weight: 700; font-size: 0.9rem; display: block; margin-bottom: 6px;">
          Upload Message / Banking Alert Screenshot:
        </label>
        <p style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 12px;">
          Upload PNG, JPEG, or WEBP image of suspicious WhatsApp chats or SMS alerts.
        </p>
        <div class="screenshot-dropzone" id="scanner-dropzone">
          ${icon('uploadCloud', 'icon', 36)}
          <p style="font-size: 0.875rem; margin-top: 8px;">Drag & Drop screenshot here, or click to browse</p>
          <input type="file" id="scanner-file-input" accept="image/*" style="display: none;" />
        </div>
        <div id="scanner-img-preview" style="margin-top: 10px;"></div>
      </div>
    `;
  }

  // Default: Message Analysis
  return `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
      <label style="font-weight: 700; font-size: 0.9rem;">
        Paste Suspicious SMS or WhatsApp Text:
      </label>
      <button class="btn btn-icon" id="clear-scan-input-btn" title="Clear text">
        ${icon('trash2', 'icon', 14)}
      </button>
    </div>

    <textarea 
      id="scanner-input-text" 
      class="scanner-textarea" 
      placeholder="Paste full SMS message here (e.g. Benazir 8171 notification, OTP alert, recruitment offer)..."
    >${scanState.inputText || ''}</textarea>

    <div style="margin-bottom: 16px;">
      <span style="font-size: 0.75rem; color: var(--text-muted); display: block; margin-bottom: 6px;">
        Quick Pakistani Test Cases:
      </span>
      <div class="preset-pills">
        <button class="preset-pill" data-sample="8171">
          ${icon('alertTriangle', 'icon', 12)} Fake 8171 BISP SMS
        </button>
        <button class="preset-pill" data-sample="otp">
          ${icon('lock', 'icon', 12)} Bank OTP Phishing
        </button>
        <button class="preset-pill" data-sample="job">
          ${icon('fileText', 'icon', 12)} Pak Army Job Fee Scam
        </button>
        <button class="preset-pill" data-sample="legit">
          ${icon('shieldCheck', 'icon', 12)} Legitimate Bank Alert
        </button>
      </div>
    </div>

    <button class="btn btn-primary" id="run-forensic-scan-btn" style="width: 100%; padding: 12px;">
      ${icon('search', 'icon', 16)} Run Multi-Agent Forensic Investigation
    </button>
  `;
}

function renderVerdictCard(v, originalInput) {
  return `
    <div class="verdict-box card-glow">
      <div class="verdict-header">
        <div>
          <span class="badge ${v.badgeClass}" style="margin-bottom: 8px;">${v.verdict}</span>
          <h3 style="font-size: 1.25rem; margin-top: 6px;">${v.summary}</h3>
        </div>
        <div class="verdict-score-ring ${v.scoreClass}">
          <span>${v.riskScore}</span>
          <span style="font-size: 0.6rem; text-transform: uppercase;">Risk Score</span>
        </div>
      </div>

      <div style="margin-bottom: 16px;">
        <h4 style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 8px; text-transform: uppercase;">
          Detected Threat Indicators:
        </h4>
        <ul class="flags-list">
          ${v.flags.map(f => `
            <li class="flag-item ${v.riskScore >= 70 ? 'flag-danger' : ''}">
              ${icon(v.riskScore >= 70 ? 'alertTriangle' : 'info', 'icon', 16)}
              <span>${f}</span>
            </li>
          `).join('')}
        </ul>
      </div>

      <div style="margin-bottom: 20px;">
        <h4 style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 8px; text-transform: uppercase;">
          Prescribed Legal & Security Steps:
        </h4>
        <ul style="padding-left: 20px; font-size: 0.875rem; display: flex; flex-direction: column; gap: 6px;">
          ${v.recommendations.map(r => `<li>${r}</li>`).join('')}
        </ul>
      </div>

      <div style="display: flex; gap: 10px; flex-wrap: wrap; padding-top: 14px; border-top: 1px solid var(--border-subtle);">
        <button class="btn btn-secondary" id="open-report-modal-btn">
          ${icon('printer', 'icon', 14)} View Full Dossier & Print PDF
        </button>
        <button class="btn btn-outline" id="consult-maha-with-scan-btn">
          ${icon('sparkles', 'icon', 14)} Deep Investigation with Maha AI
        </button>
        <a href="https://complaints.fia.gov.pk" target="_blank" rel="noopener" class="btn btn-danger">
          ${icon('externalLink', 'icon', 14)} File FIA NR3C Complaint
        </a>
      </div>
    </div>
  `;
}
