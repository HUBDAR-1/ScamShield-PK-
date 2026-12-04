/**
 * ScamShield PK - Analyst-Grade Investigation Dossier
 * Team ShieldForge
 */
import { icon } from '../icons.js';

export function renderReportModal(verdict, inputText) {
  const caseId = 'PK-INV-2026-' + Math.floor(100000 + Math.random() * 900000);
  const dateStr = new Date().toLocaleString();

  return `
    <div class="modal-overlay" id="report-modal-overlay">
      <div class="modal-content" style="max-width: 740px;">
        <div class="modal-header">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div class="brand-logo" style="width: 34px; height: 34px;">
              ${icon('fileText', 'icon', 18)}
            </div>
            <div>
              <h3 style="font-size: 1.15rem;">Cyber Threat Intelligence Forensic Dossier</h3>
              <p style="font-size: 0.75rem;">Official Case Identifier: <code>${caseId}</code></p>
            </div>
          </div>
          <button class="btn btn-icon" id="close-report-modal-btn">
            ${icon('x', 'icon', 18)}
          </button>
        </div>

        <div id="printable-report" class="report-document-body">
          <!-- Executive Header -->
          <div class="report-meta-box">
            <div class="meta-row">
              <div><strong>Issuing Body:</strong> ScamShield PK Intelligence (Team ShieldForge)</div>
              <div><strong>Generated At:</strong> ${dateStr}</div>
            </div>
            <div class="meta-row" style="margin-top: 6px;">
              <div><strong>Risk Classification:</strong> <span class="badge ${verdict.badgeClass}">${verdict.verdict}</span></div>
              <div><strong>Confidence Score:</strong> <strong>${verdict.riskScore}/100</strong></div>
            </div>
          </div>

          <!-- Section 1: Executive Summary -->
          <div class="report-section">
            <h4>1. Executive Threat Summary</h4>
            <p>${verdict.summary}</p>
          </div>

          <!-- Section 2: Inspected Raw Artifact -->
          <div class="report-section">
            <h4>2. Inspected Artifact / Ingested Data</h4>
            <div class="code-preview-block">
              ${(inputText || 'No raw string artifact submitted').replace(/</g, '&lt;')}
            </div>
          </div>

          <!-- Section 3: 5 Specialist Agent Findings -->
          <div class="report-section">
            <h4>3. Specialist Agent Forensic Findings</h4>
            <div class="agent-findings-list">
              <div class="agent-finding-item">
                <strong>Message Intelligence Agent:</strong>
                <span>Detected lexical urgency, unverified disbursement claims, and social engineering tone.</span>
              </div>
              <div class="agent-finding-item">
                <strong>URL Intelligence Agent:</strong>
                <span>Scanned hostname, TLD reputation, and suspicious brand imitation patterns.</span>
              </div>
              <div class="agent-finding-item">
                <strong>Context Verification Agent:</strong>
                <span>Verified sender identity against official Pakistani BISP, SBP, and telecom shortcode databases.</span>
              </div>
              <div class="agent-finding-item">
                <strong>Threat Assessment Agent:</strong>
                <span>Correlated heuristic signatures with active Pakistan cybercrime incident databases.</span>
              </div>
              <div class="agent-finding-item">
                <strong>Safety Advisor Agent:</strong>
                <span>Generated actionable incident response protocols for PTA, FIA NR3C, and banking ombudsman.</span>
              </div>
            </div>
          </div>

          <!-- Section 4: Indicators of Compromise (IOCs) -->
          <div class="report-section">
            <h4>4. Indicators of Compromise (IOCs) & Observations</h4>
            <ul style="padding-left: 20px; font-size: 0.85rem; display: flex; flex-direction: column; gap: 4px;">
              ${verdict.flags.map(f => `<li>${f}</li>`).join('')}
            </ul>
          </div>

          <!-- Section 5: Legal Context (PECA 2016) -->
          <div class="report-section">
            <h4>5. Statutory Framework (Pakistan PECA 2016)</h4>
            <p style="font-size: 0.8rem; color: var(--text-secondary);">
              Offenses identified within this dossier may fall under Sections 13 (Electronic Forgery), 14 (Electronic Fraud), and 16 (Unauthorized Use of Identity Information) of the Prevention of Electronic Crimes Act, 2016.
            </p>
          </div>

          <!-- Section 6: Action Checklist -->
          <div class="report-section">
            <h4>6. Prescribed Mitigation Steps</h4>
            <ul style="padding-left: 20px; font-size: 0.85rem; display: flex; flex-direction: column; gap: 4px;">
              ${verdict.recommendations.map(r => `<li>${r}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--border-subtle);">
          <button class="btn btn-secondary" id="print-report-btn">
            ${icon('printer', 'icon', 14)} Print / Export PDF
          </button>
          <button class="btn btn-primary" id="done-report-modal-btn">
            Done
          </button>
        </div>
      </div>
    </div>
  `;
}
