/**
 * MAHA AI - Dedicated Security Investigation Lab & 3D Threat Intelligence View
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 * Full LocalStorage persistence, search, filtering, and single-click dossier restoration.
 */
import { icon } from '../icons.js';
import { securityService } from '../services/securityInvestigationService.js';

export function renderSecurityLabView(labState = {}) {
  const currentRecord = labState.currentRecord || null;
  const isAnalyzing = labState.isAnalyzing || false;
  const allHistory = securityService.getHistory();
  const selectedType = labState.selectedType || 'sms';
  const searchQuery = (labState.searchQuery || '').toLowerCase().trim();
  const verdictFilter = labState.verdictFilter || 'all';

  const types = [
    { id: 'sms', label: 'SMS / 8171 Alert' },
    { id: 'email', label: 'Phishing Email' },
    { id: 'job', label: 'Fake Job Offer' },
    { id: 'url', label: 'Suspicious URL' },
    { id: 'financial', label: 'Banking / Easypaisa Scam' }
  ];

  // Apply search & verdict filtering to history
  const filteredHistory = allHistory.filter(item => {
    const rep = item.report || {};
    const riskClass = (rep.riskClassification || '').toLowerCase();
    
    if (verdictFilter === 'critical_high') {
      if (riskClass !== 'critical' && riskClass !== 'high') return false;
    } else if (verdictFilter === 'suspicious') {
      if (riskClass !== 'medium') return false;
    } else if (verdictFilter === 'safe') {
      if (riskClass !== 'low' && riskClass !== 'safe') return false;
    }

    if (searchQuery) {
      const txt = (item.inputContent || '').toLowerCase();
      const id = (item.id || '').toLowerCase();
      const summary = (rep.executiveSummary || '').toLowerCase();
      const typeStr = (item.type || '').toLowerCase();
      if (!txt.includes(searchQuery) && !id.includes(searchQuery) && !summary.includes(searchQuery) && !typeStr.includes(searchQuery)) {
        return false;
      }
    }

    return true;
  });

  return `
    <div class="security-lab-container">
      <!-- 1. Lab Header & Brand Bar -->
      <div class="security-lab-header">
        <div class="security-lab-title-group">
          <div class="sec-badge">
            ${icon('shield', 'sec-icon', 18)}
            <span>FORENSIC SECURITY LAB</span>
          </div>
          <h1 class="sec-heading">Threat Intelligence & Deep Forensic Scanner</h1>
          <p class="sec-subheading">
            Dedicated cyber forensics sandbox. Analyze suspicious messages, phishing emails, fake job offers, and Pakistani financial fraud in a zero-risk inspection environment with persistent audit history.
          </p>
        </div>
      </div>

      <div class="security-lab-grid">
        <!-- LEFT COLUMN: Investigation Input Deck & History Manager -->
        <div class="sec-input-column">
          <div class="sec-card-3d input-card">
            <div class="sec-card-header">
              <span class="sec-card-title">Investigation Target</span>
              <span class="sec-mode-badge">${types.find(t => t.id === selectedType)?.label || 'General'}</span>
            </div>

            <!-- Threat Category Selector Tabs -->
            <div class="sec-category-pills">
              ${types.map(t => `
                <button type="button" class="sec-cat-btn ${t.id === selectedType ? 'active' : ''}" data-sectype="${t.id}">
                  <span>${t.label}</span>
                </button>
              `).join('')}
            </div>

            <!-- Text Input Area -->
            <div class="sec-textarea-wrapper">
              <textarea 
                id="sec-threat-input" 
                class="sec-textarea" 
                rows="5" 
                placeholder="Paste suspicious text, SMS content (e.g. 8171 Ehsaas balance alert), phishing email text, or suspicious URL here..."
              >${labState.inputText || ''}</textarea>
            </div>

            <!-- Upload Screenshot / Document -->
            <div class="sec-file-tray">
              <input type="file" id="sec-file-upload-input" style="display: none;" accept="image/png,image/jpeg,image/webp,.pdf,.docx,.txt" />
              <button type="button" class="sec-file-btn" id="sec-upload-trigger-btn">
                ${icon('image', 'icon', 15)}
                <span>Attach Screenshot / File</span>
              </button>
              ${labState.screenshot ? `
                <div class="sec-attached-file-pill">
                  <span>${labState.screenshot.name || 'Screenshot attached'}</span>
                  <button type="button" id="sec-remove-file-btn" title="Remove attachment">${icon('x', 'icon', 12)}</button>
                </div>
              ` : ''}
            </div>

            <!-- Action Controls -->
            <div class="sec-actions-row">
              <button type="button" class="sec-clear-btn" id="sec-clear-input-btn">
                <span>Clear</span>
              </button>
              <button type="button" class="sec-analyze-btn ${isAnalyzing ? 'analyzing' : ''}" id="sec-run-analysis-btn" ${isAnalyzing ? 'disabled' : ''}>
                ${isAnalyzing ? `
                  <span class="pulse-dot"></span>
                  <span>Executing Forensic Deep Scan...</span>
                ` : `
                  ${icon('shield', 'icon', 16)}
                  <span>Analyze Threat</span>
                `}
              </button>
            </div>
          </div>

          <!-- History Accordion Card with Live Search & Filter -->
          <div class="sec-card-3d history-card">
            <div class="sec-card-header">
              <div class="sec-card-title-group">
                <span class="sec-card-title">Investigation Records</span>
                <span class="sec-count-badge">${allHistory.length}</span>
              </div>
              ${allHistory.length > 0 ? `
                <button type="button" class="sec-hist-clear-all-btn" id="sec-clear-all-history-btn" title="Clear all investigation records">
                  ${icon('trash2', 'icon', 13)}
                  <span>Clear All</span>
                </button>
              ` : ''}
            </div>

            ${allHistory.length > 0 ? `
              <!-- Filter & Search Toolbar -->
              <div class="sec-hist-toolbar">
                <div class="sec-hist-search-box">
                  ${icon('search', 'hist-search-icon', 13)}
                  <input 
                    type="text" 
                    id="sec-search-input" 
                    class="sec-hist-search-input" 
                    placeholder="Search past scans..." 
                    value="${escapeHtml(labState.searchQuery || '')}"
                  />
                  ${labState.searchQuery ? `
                    <button type="button" class="sec-hist-clear-search-btn" id="sec-clear-search-btn">
                      ${icon('x', 'icon', 12)}
                    </button>
                  ` : ''}
                </div>
                <div class="sec-hist-filter-box">
                  <select id="sec-verdict-filter-select" class="sec-hist-select">
                    <option value="all" ${verdictFilter === 'all' ? 'selected' : ''}>All Risks</option>
                    <option value="critical_high" ${verdictFilter === 'critical_high' ? 'selected' : ''}>High Risk</option>
                    <option value="suspicious" ${verdictFilter === 'suspicious' ? 'selected' : ''}>Medium</option>
                    <option value="safe" ${verdictFilter === 'safe' ? 'selected' : ''}>Low / Safe</option>
                  </select>
                </div>
              </div>
            ` : ''}

            ${filteredHistory.length === 0 ? `
              <div class="sec-empty-history">
                <span>${allHistory.length === 0 ? 'No previous investigation records stored. Submitted scans will be recorded here.' : 'No records match your filter criteria.'}</span>
              </div>
            ` : `
              <div class="sec-history-list">
                ${filteredHistory.map(item => {
                  const rep = item.report || {};
                  const riskClass = (rep.riskClassification || 'low').toLowerCase();
                  const isCur = currentRecord && currentRecord.id === item.id;
                  return `
                    <div class="sec-history-item ${isCur ? 'active' : ''}" data-invid="${item.id}">
                      <div class="sec-hist-header">
                        <span class="sec-hist-id">${item.id}</span>
                        <div class="sec-hist-header-right">
                          <span class="sec-hist-score score-${riskClass}">${rep.riskScore ?? 0}/100</span>
                          <button type="button" class="sec-hist-item-del-btn" data-delsecinv="${item.id}" title="Delete record">
                            ${icon('trash2', 'icon', 12)}
                          </button>
                        </div>
                      </div>
                      <div class="sec-hist-text">${escapeHtml((item.inputContent || 'Attached artifact').slice(0, 56))}...</div>
                      <div class="sec-hist-footer">
                        <span class="sec-hist-date">${item.timestamp || 'Recent'}</span>
                        <span class="sec-hist-type-pill">${escapeHtml(item.type || 'sms')}</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>

        <!-- RIGHT COLUMN: 3D Forensic Intelligence Report -->
        <div class="sec-report-column" id="sec-report-container">
          ${renderForensicReport(currentRecord, isAnalyzing)}
        </div>
      </div>
    </div>
  `;
}

function renderForensicReport(record, isAnalyzing) {
  if (isAnalyzing) {
    return `
      <div class="sec-card-3d report-card scanning-card">
        <div class="sec-scanner-orb">
          <div class="scanner-ring ring-1"></div>
          <div class="scanner-ring ring-2"></div>
          <img src="assets/maha_avatar_round.png" alt="Maha AI" class="scanner-logo" />
        </div>
        <h3 class="scanner-title">Executing Deep Threat Forensics</h3>
        <p class="scanner-desc">Extracting indicators, evaluating social engineering vectors, and correlating with fraud intelligence models...</p>
      </div>
    `;
  }

  if (!record || !record.report) {
    return `
      <div class="sec-card-3d report-card empty-report-card">
        <div class="empty-graphic-box">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#70D9E8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        </div>
        <h3 class="empty-title">Ready for Security Investigation</h3>
        <p class="empty-desc">
          Paste any suspicious message, SMS, phishing email, or URL on the left and click <strong>Analyze Threat</strong> to generate a multi-vector 3D intelligence report. Or select an existing record from history to inspect its complete findings.
        </p>
      </div>
    `;
  }

  const rep = record.report;
  const score = rep.riskScore || 0;
  const classification = rep.riskClassification || 'Medium';
  const verdict = rep.verdict || 'SUSPICIOUS';

  // SVG Gauge calculations
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let gaugeColor = '#10B981'; // Green
  if (score >= 40) gaugeColor = '#F59A16'; // Orange
  if (score >= 70) gaugeColor = '#EF4444'; // Red

  return `
    <div class="sec-card-3d report-card" id="printable-forensic-report">
      <!-- Report Header -->
      <div class="report-top-header">
        <div class="rep-id-block">
          <span class="rep-badge">FORENSIC DOSSIER</span>
          <span class="rep-id">${record.id}</span>
          <span class="rep-time">${record.timestamp || ''}</span>
          <span class="rep-status-tag status-completed">${record.status || 'Completed'}</span>
        </div>
        <div class="rep-export-tray">
          <button type="button" class="rep-btn" id="sec-copy-report-btn" title="Copy report text">
            ${icon('copy', 'icon', 13)} <span>Copy</span>
          </button>
          <button type="button" class="rep-btn" id="sec-print-report-btn" title="Print Dossier">
            ${icon('fileText', 'icon', 13)} <span>Print</span>
          </button>
          <button type="button" class="studio-quick-export-btn" id="sec-export-studio-btn" title="Send to Creation Studio for PDF, DOCX, XLSX, or PPTX export">
            ${icon('layers', 'icon', 13)} <span>Export in Creation Studio</span>
          </button>
        </div>
      </div>

      <!-- Verdict Banner & Radial Gauge -->
      <div class="verdict-hero-card verdict-${classification.toLowerCase()}">
        <div class="gauge-container">
          <svg class="radial-gauge-svg" width="130" height="130" viewBox="0 0 130 130">
            <circle class="gauge-bg" cx="65" cy="65" r="${radius}" stroke-width="10" />
            <circle 
              class="gauge-progress" 
              cx="65" 
              cy="65" 
              r="${radius}" 
              stroke-width="10" 
              stroke="${gaugeColor}"
              stroke-dasharray="${circumference}" 
              stroke-dashoffset="${strokeDashoffset}"
            />
          </svg>
          <div class="gauge-center-text">
            <span class="gauge-score">${score}</span>
            <span class="gauge-max">/ 100</span>
          </div>
        </div>

        <div class="verdict-summary-block">
          <div class="verdict-pill verdict-pill-${classification.toLowerCase()}">
            <span>${verdict} — ${classification.toUpperCase()} THREAT RISK</span>
          </div>
          <p class="verdict-exec-summary">${escapeHtml(rep.executiveSummary || 'No executive summary available.')}</p>
          <div class="verdict-confidence">
            <span>Confidence Assessment: <strong>${escapeHtml(rep.confidenceLevel || 'High')}</strong></span>
            ${record.fileMeta ? ` &bull; <span>File: <strong>${escapeHtml(record.fileMeta.name)}</strong></span>` : ''}
          </div>
        </div>
      </div>

      <!-- Threat Indicators & Suspicious Cues -->
      <div class="rep-section">
        <h4 class="rep-section-title">Threat Indicators & Signatures</h4>
        <div class="indicators-chip-grid">
          ${(rep.threatIndicators || []).map(ind => `
            <div class="indicator-chip">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2.5"><path d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>
              <span>${escapeHtml(ind)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Extracted Evidence Table -->
      <div class="rep-section">
        <h4 class="rep-section-title">Extracted Evidence & Verification Status</h4>
        <div class="table-responsive">
          <table class="rep-evidence-table">
            <thead>
              <tr>
                <th>Evidence Field</th>
                <th>Extracted Value</th>
                <th>Verification Status</th>
              </tr>
            </thead>
            <tbody>
              ${(rep.extractedEvidence || []).map(ev => `
                <tr>
                  <td class="ev-type">${escapeHtml(ev.type)}</td>
                  <td class="ev-val">${escapeHtml(ev.value)}</td>
                  <td class="ev-status status-${(ev.status || '').includes('Detected') || (ev.status || '').includes('Verified') ? 'detected' : 'unverified'}">
                    ${escapeHtml(ev.status)}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Recommended Protective Actions -->
      <div class="rep-section">
        <h4 class="rep-section-title">Recommended Countermeasures</h4>
        <ul class="rep-actions-list">
          ${(rep.recommendedActions || []).map(act => `
            <li class="rep-action-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              <span>${escapeHtml(act)}</span>
            </li>
          `).join('')}
        </ul>
      </div>

      <!-- Forensic Disclaimer & Scope -->
      <div class="rep-disclaimer-box">
        <strong>Forensic Scope & Limitations:</strong> ${escapeHtml(rep.limitations || 'Static content analysis based on submitted markers.')}
      </div>

      ${record.linkedDeliverables && record.linkedDeliverables.length > 0 ? `
        <div class="ws-linked-bar">
          <strong>Linked Creation Studio Deliverables:</strong>
          ${record.linkedDeliverables.map(ld => `
            <button type="button" class="ws-mini-btn" data-downloadstudio="${ld.id}">
              ${icon('download', 'icon', 12)} <span>${escapeHtml(ld.fileName)} (${escapeHtml((ld.fileType || '').toUpperCase())})</span>
            </button>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
