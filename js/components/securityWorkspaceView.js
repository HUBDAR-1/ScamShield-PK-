/**
 * Scam Shield PK - Automated Security Workspace & Professional Graphical Report UI
 * One Start Action -> Automatic 7-Stage Pipeline -> Rich Graphical Intelligence Report
 * Zero-emoji policy.
 */
import { icon } from '../icons.js';
import { historyStorageService } from '../services/historyStorageService.js';
import { SECURITY_WORKSPACE_STEPS, securityWorkspaceService } from '../services/securityWorkspaceService.js';

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pillClass(status) {
  const s = (status || 'Pending').toLowerCase();
  if (s === 'completed' || s === 'ready') return 'pill-completed';
  if (s === 'running') return 'pill-running';
  if (s === 'skipped' || s === 'completed (with limitations)') return 'pill-skipped';
  if (s === 'failed') return 'pill-failed';
  return 'pill-pending';
}

function renderSvgRiskGauge(score, verdict = 'PENDING') {
  const hasScore = typeof score === 'number' && !Number.isNaN(score);
  const s = hasScore ? Math.max(0, Math.min(100, Math.round(score))) : 0;
  const color = !hasScore ? '#94A3B8' : (s >= 70 ? '#EF4444' : (s >= 50 ? '#F97316' : (s >= 35 ? '#F59E0B' : '#10B981')));
  const radius = 58;
  const circumference = Math.PI * radius;
  const offset = circumference - (s / 100) * circumference;

  return `
    <div class="sw-gauge-box">
      <svg viewBox="0 0 150 92" class="sw-gauge-svg" aria-label="Risk Severity Gauge">
        <path d="M 17 78 A 58 58 0 0 1 133 78" fill="none" stroke="#E2E8F0" stroke-width="12" stroke-linecap="round" />
        <path d="M 17 78 A 58 58 0 0 1 133 78" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" />
        <text x="75" y="60" text-anchor="middle" font-size="24" font-weight="800" fill="#0F172A">${hasScore ? s : '--'}</text>
        <text x="75" y="79" text-anchor="middle" font-size="9.5" font-weight="800" fill="${color}">${esc(verdict)}</text>
      </svg>
    </div>
  `;
}

function renderSvgDistributionBars(bars = []) {
  const nonZeroOrAll = bars.filter(b => b && typeof b.value === 'number');
  if (!nonZeroOrAll.length) return '';
  const maxVal = Math.max(...nonZeroOrAll.map(b => b.value), 1);
  return `
    <div class="sw-bars-chart">
      ${nonZeroOrAll.map(b => {
        const pct = Math.round((b.value / maxVal) * 100);
        return `
          <div class="sw-bar-row">
            <span class="sw-bar-label">${esc(b.label)}</span>
            <div class="sw-bar-track">
              <div class="sw-bar-fill" style="width: ${b.value > 0 ? Math.max(8, pct) : 2}%; background: ${b.color || '#0284C7'};"></div>
            </div>
            <span class="sw-bar-num">${b.value}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderSvgRelationshipGraph(nodes = []) {
  if (!nodes || nodes.length < 2) return '';
  const cx = 190;
  const cy = 100;
  const satNodes = nodes.slice(1);
  const r = 74;

  return `
    <svg viewBox="0 0 380 200" class="sw-rel-svg" aria-label="Evidence Relationship Graph">
      ${satNodes.map((n, idx) => {
        const ang = (idx / satNodes.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(ang) * r * 1.5;
        const y = cy + Math.sin(ang) * r * 0.92;
        const nodeCol = n.status === 'Failed' ? '#EF4444' : (n.status === 'Skipped' ? '#F59E0B' : (n.role.includes('Research') ? '#7C3AED' : '#0284C7'));
        return `
          <line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#7DD3FC" stroke-width="1.6" stroke-dasharray="4 3" />
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="#FFFFFF" stroke="${nodeCol}" stroke-width="2.2" />
          <text x="${x.toFixed(1)}" y="${(y + 2.5).toFixed(1)}" text-anchor="middle" font-size="6.8" font-weight="700" fill="#0F172A">${esc((n.role || '').split(' ')[0])}</text>
          <text x="${x.toFixed(1)}" y="${(y + 30).toFixed(1)}" text-anchor="middle" font-size="7.2" fill="#475569">${esc((n.label || '').slice(0, 16))}</text>
        `;
      }).join('')}
      <circle cx="${cx}" cy="${cy}" r="24" fill="#0F172A" stroke="#38BDF8" stroke-width="2.5" />
      <text x="${cx}" y="${cy + 3}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#FFFFFF">HUB</text>
    </svg>
  `;
}

export function renderSecurityWorkspaceView(swState = {}) {
  const ws = swState.currentWorkspace;
  const isRunning = Boolean(ws?.isRunning);
  const progressPct = securityWorkspaceService.getProgressPercent(ws);
  const elapsedSec = ws?.timing?.elapsedMs ? (ws.timing.elapsedMs / 1000).toFixed(1) : '0.0';
  const savedWorkspaces = historyStorageService.getSecurityWorkspaces();
  const legacyInvestigations = historyStorageService.getInvestigations();
  const legacyDeliverables = historyStorageService.getDeliverables();

  const reportReady = ws?.steps?.report?.status === 'Completed';
  const showProgress = isRunning || progressPct > 0;

  return `
    <div class="container sw-page">
      <!-- 1. Workspace Header -->
      <div class="sw-dashboard-hero">
        <div class="sw-hero-top">
          <div>
            <div class="sw-badge-row">
              <span class="sw-id-pill">${esc(ws?.id || 'NEW-DRAFT')}</span>
              <span class="wfl-status-pill ${pillClass(ws?.overallStatus || 'Draft')}">${esc(ws?.overallStatus || 'Draft')}</span>
            </div>
            <h1 class="sw-title">Automated Security Workspace</h1>
            <p class="sw-subtitle">Submit evidence once and click Start Investigation. All 7 stages execute automatically to produce a persistent graphical intelligence report.</p>
          </div>
          <div class="sw-header-actions">
            <button type="button" class="btn btn-primary btn-sm" id="sw-new-btn" ${isRunning ? 'disabled' : ''}>
              ${icon('plus', 'icon', 14)} New Investigation
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="sw-scroll-history-btn">
              ${icon('clock', 'icon', 14)} History (${savedWorkspaces.length + legacyInvestigations.length})
            </button>
          </div>
        </div>
      </div>

      ${swState.errorMsg ? `<div class="wfl-error-box" style="margin-bottom: 16px;">${esc(swState.errorMsg)}</div>` : ''}

      <!-- 2. One-Click Evidence Intake Card -->
      <div class="sw-panel-card" style="margin-bottom: 20px;">
        <div class="sw-step-head">
          <div>
            <h2>Evidence Intake</h2>
            <p>Provide a suspicious URL, email/message, screenshot, PDF, DOCX, or TXT artifact.</p>
          </div>
          <span class="sw-source-tag">Single-Click Automated Pipeline</span>
        </div>

        <div class="sw-form-grid">
          <div class="sw-field">
            <label for="sw-url-input">Suspicious URL (Optional)</label>
            <input type="url" id="sw-url-input" class="studio-input" value="${esc(ws?.input?.url || '')}" placeholder="https://example-verify-login.xyz" ${isRunning ? 'disabled' : ''} />
          </div>
          <div class="sw-field">
            <label for="sw-type-select">Threat Category</label>
            <select id="sw-type-select" class="studio-select" ${isRunning ? 'disabled' : ''}>
              <option value="sms" ${ws?.input?.type === 'sms' ? 'selected' : ''}>SMS / 8171 Alert</option>
              <option value="email" ${ws?.input?.type === 'email' ? 'selected' : ''}>Phishing Email</option>
              <option value="url" ${ws?.input?.type === 'url' ? 'selected' : ''}>Suspicious URL</option>
              <option value="job" ${ws?.input?.type === 'job' ? 'selected' : ''}>Fake Job Offer</option>
              <option value="financial" ${ws?.input?.type === 'financial' ? 'selected' : ''}>Banking / Wallet Fraud</option>
            </select>
          </div>
        </div>

        <div class="sw-field" style="margin-top: 12px;">
          <label for="sw-message-input">Email / Message / Forensic Context</label>
          <textarea id="sw-message-input" class="sec-textarea" rows="3" placeholder="Paste suspicious email headers, SMS text, WhatsApp message, or notes..." ${isRunning ? 'disabled' : ''}>${esc(ws?.input?.message || '')}</textarea>
        </div>

        <div class="sw-dropzone" id="sw-upload-btn" role="button" tabindex="0">
          <input type="file" id="sw-file-input" style="display: none;" accept="image/png,image/jpeg,image/webp,.pdf,.docx,.txt" ${isRunning ? 'disabled' : ''} />
          <div class="sw-dropzone-icon">${icon('upload', 'icon', 20)}</div>
          <div class="sw-dropzone-text">
            <strong>Attach Screenshot or Document</strong>
            <span>PNG, JPEG, WEBP, PDF, DOCX, TXT (Max 8 MB)</span>
          </div>
          ${swState.uploadProgress ? `<span class="sw-upload-status">${esc(swState.uploadProgress)}</span>` : ''}
        </div>

        ${(ws?.input?.evidenceList || []).length > 0 ? `
          <div class="sw-evidence-grid">
            ${ws.input.evidenceList.map(ev => `
              <div class="sw-evidence-card">
                <div class="sw-ev-info">
                  ${ev.base64 && (ev.type || '').startsWith('image/') ? `<img src="${ev.base64}" alt="${esc(ev.name)}" class="sw-ev-thumb" />` : `<div class="sw-ev-file-badge">${icon('fileText', 'icon', 18)}</div>`}
                  <div style="min-width:0;">
                    <div class="sw-ev-name">${esc(ev.name)}</div>
                    <div class="sw-ev-meta">${esc(ev.type || 'file')} &bull; ${Math.max(1, Math.round((ev.size || 0) / 1024))} KB</div>
                  </div>
                </div>
                ${!isRunning ? `<button type="button" class="btn btn-secondary btn-sm" data-swremoveev="${esc(ev.id)}">Remove</button>` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="wfl-actions-row">
          <button type="button" class="btn btn-primary" id="sw-start-auto-btn" ${isRunning ? 'disabled' : ''}>
            ${isRunning ? `<span class="pulse-dot"></span> <span>Investigating Automatically (${progressPct}%)...</span>` : `${icon('shield', 'icon', 16)} <span>Start Investigation</span>`}
          </button>
          ${reportReady && !isRunning ? `<button type="button" class="btn btn-secondary" id="sw-rerun-auto-btn">Re-Run Investigation</button>` : ''}
        </div>
      </div>

      <!-- 3. Live Visual Progress Dashboard -->
      ${showProgress ? renderAutomatedProgressDashboard(ws, progressPct, elapsedSec) : ''}

      <!-- 4. Complete Professional Graphical Report + Export -->
      ${reportReady ? renderGraphicalIntelligenceReport(ws) : ''}

      <!-- 5. Persistent Investigation & Report History -->
      <div class="sw-panel-card" id="sw-history-anchor" style="margin-top: 22px;">
        ${renderWorkspaceHistorySection(savedWorkspaces, legacyInvestigations, legacyDeliverables)}
      </div>
    </div>
  `;
}

function renderAutomatedProgressDashboard(ws, progressPct, elapsedSec) {
  const activeMeta = SECURITY_WORKSPACE_STEPS.find(s => s.num === ws.currentStep) || SECURITY_WORKSPACE_STEPS[0];
  return `
    <div class="sw-progress-dashboard">
      <div class="sw-prog-top">
        <div>
          <span class="sw-report-tag">AUTOMATED PIPELINE TELEMETRY</span>
          <h3>${ws.isRunning ? `Running Stage ${activeMeta.num}: ${esc(activeMeta.label)}` : `Pipeline ${esc(ws.overallStatus)}`}</h3>
        </div>
        <div class="sw-prog-metrics">
          <span class="sw-metric-pill">Progress: <strong>${progressPct}%</strong></span>
          <span class="sw-metric-pill">Elapsed: <strong>${elapsedSec}s</strong></span>
        </div>
      </div>

      <div class="sw-prog-bar-track">
        <div class="sw-prog-bar-fill" style="width: ${progressPct}%;"></div>
      </div>

      <div class="sw-7stage-timeline">
        ${SECURITY_WORKSPACE_STEPS.map(st => {
          const stObj = ws.steps[st.key] || { status: 'Pending', statusNote: 'Pending' };
          const status = stObj.status || 'Pending';
          return `
            <div class="sw-stage-tile tile-${status.toLowerCase()}">
              <div class="sw-tile-top">
                <span class="sw-step-num">${status === 'Completed' || status === 'Ready' ? icon('check', 'icon', 12) : st.num}</span>
                <span class="wfl-status-pill ${pillClass(status)}">${esc(status)}</span>
              </div>
              <div class="sw-tile-title">${esc(st.label)}</div>
              <div class="sw-tile-note">${esc(stObj.statusNote || '')}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderGraphicalIntelligenceReport(ws) {
  const inv = ws.steps.investigation?.record;
  const rep = inv?.report || {};
  const res = ws.steps.research?.record;
  const analytics = ws.steps.monitoring?.analytics || {};
  const draft = ws.steps.creation?.draft || {};
  const s7 = ws.steps.export || {};
  const isHeuristic = Boolean(rep.visualAnalysisCompleted === false || (rep.limitations || '').toLowerCase().includes('heuristic'));
  const urls = rep.suspiciousUrls || (ws.input.url ? [ws.input.url] : []);
  const sources = res?.sources || [];

  return `
    <div class="sw-rich-report" id="sw-graphical-report-root">
      <!-- Report Cover Header -->
      <div class="sw-rich-cover">
        <div>
          <span class="sw-cover-kicker">SCAM SHIELD PK &bull; CYBERSECURITY INTELLIGENCE REPORT</span>
          <h2>${esc(draft.title || `Investigation Dossier (${ws.id})`)}</h2>
          <p class="sw-cover-meta">ID: ${esc(ws.id)} &bull; Generated: ${esc(ws.steps.report?.generatedAt ? new Date(ws.steps.report.generatedAt).toLocaleString() : '')} &bull; Duration: ${((ws.timing?.elapsedMs || 0) / 1000).toFixed(1)}s</p>
        </div>
        <div class="sw-cover-badges">
          <span class="sw-verify-badge ${isHeuristic ? 'badge-heuristic' : 'badge-verified'}">
            ${isHeuristic ? 'Heuristic Pattern Analysis' : 'AI + Forensic Analysis'}
          </span>
        </div>
      </div>
      ${ws.steps.creation?.usedFallbackDraft ? `
        <div class="wfl-skipped-box" style="margin-bottom: 14px;">
          <strong>Local Fallback Synthesis Notice:</strong> Gemini AI report drafting was unavailable or timed out. Report sections were assembled locally from verified investigation findings without AI rewriting.
        </div>
      ` : ''}

      <!-- Executive Risk Overview + Severity Distribution -->
      <div class="sw-report-grid-2">
        <div class="sw-report-card">
          <strong class="sw-card-subhead">Executive Risk Assessment</strong>
          ${renderSvgRiskGauge(rep.riskScore, rep.verdict || (ws.steps.investigation.status === 'Failed' ? 'FAILED' : 'INCONCLUSIVE'))}
          <p class="sw-summary-p">${esc(draft.executiveSummary || rep.executiveSummary || ws.steps.investigation.error || 'No executive summary available.')}</p>
        </div>

        <div class="sw-report-card">
          <strong class="sw-card-subhead">Severity &amp; Indicator Distribution</strong>
          ${renderSvgDistributionBars(analytics.severityBars || [])}
          <div class="sw-evidence-mini-row">
            ${(ws.input.evidenceTypes || []).map(t => `<span class="sw-entity-chip chip-cyan">${esc(t)}</span>`).join('')}
          </div>
        </div>
      </div>

      <!-- Domain/URL Analysis + Message/Evidence Cards -->
      ${(urls.length > 0 || ws.input.message || (ws.input.evidenceList || []).length > 0) ? `
        <div class="sw-report-grid-2" style="margin-top: 16px;">
          ${urls.length > 0 ? `
            <div class="sw-report-card card-accent-orange">
              <strong class="sw-card-subhead">Domain &amp; URL Analysis</strong>
              <div class="sw-chips-row" style="margin-top: 4px;">
                ${urls.map(u => `<span class="sw-entity-chip chip-danger">${esc(u)}</span>`).join('')}
              </div>
            </div>
          ` : ''}
          ${(ws.input.message || (ws.input.evidenceList || []).length > 0) ? `
            <div class="sw-report-card card-accent-blue">
              <strong class="sw-card-subhead">Submitted Evidence Summary</strong>
              ${ws.input.message ? `<p class="sw-excerpt-box">${esc(ws.input.message.slice(0, 260))}${ws.input.message.length > 260 ? '...' : ''}</p>` : ''}
              ${(ws.input.evidenceList || []).length > 0 ? `<div class="sw-ev-meta" style="margin-top:6px;">Attachments: ${ws.input.evidenceList.map(e => esc(e.name)).join(', ')}</div>` : ''}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- Suspicious Indicators Dashboard -->
      ${(rep.threatIndicators || []).length > 0 ? `
        <div class="sw-report-card" style="margin-top: 16px;">
          <strong class="sw-card-subhead">Key Findings &amp; Suspicious Indicators</strong>
          <div class="sw-indicators-grid">
            ${rep.threatIndicators.map(ind => `
              <div class="sw-indicator-item">${icon('alertTriangle', 'icon', 14)} <span>${esc(ind)}</span></div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Research & Intelligence (Violet Accent) -->
      <div class="sw-report-card card-accent-violet" style="margin-top: 16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <strong class="sw-card-subhead" style="margin-bottom:0;">Deep Research &amp; External Intelligence</strong>
          <span class="wfl-status-pill ${pillClass(ws.steps.research?.status)}">
            ${ws.steps.research?.status === 'Failed' ? 'Incomplete (Timed Out / Unavailable)' : esc(ws.steps.research?.status || 'Pending')}
          </span>
        </div>
        ${ws.steps.research?.status === 'Failed' ? `
          <div class="wfl-skipped-box" style="margin-bottom:10px;">
            <strong>Incomplete Research Notice:</strong> ${esc(ws.steps.research.limitation || ws.steps.research.error || 'External research timed out. No external sources were fabricated.')}
          </div>
        ` : ''}
        ${sources.length > 0 ? `
          <div class="sw-sources-grid">
            ${sources.map((src, i) => `
              <div class="sw-source-card">
                <div class="sw-source-top"><span class="sw-violet-tag">Source ${i + 1}</span><span class="sw-ev-meta">${esc(src.source || 'Web')}</span></div>
                <a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer" class="sw-source-link">${esc(src.title || src.url)}</a>
                ${src.snippet ? `<p class="sw-source-snip">${esc(src.snippet)}</p>` : ''}
              </div>
            `).join('')}
          </div>
        ` : (ws.steps.research?.status !== 'Failed' ? `<p class="sw-muted-note">${esc(ws.steps.research?.limitation || ws.steps.research?.statusNote || 'No external sources retrieved.')}</p>` : '')}
      </div>

      <!-- Relationship Graph & 3D Analytics + Investigation Timeline -->
      <div class="sw-report-grid-2" style="margin-top: 16px;">
        <div class="sw-report-card">
          <strong class="sw-card-subhead">Evidence &amp; Stage Relationship Network</strong>
          ${renderSvgRelationshipGraph(analytics.nodes || [])}
          <div id="sw-three-container" class="sw-three-viewport" style="height: 200px; margin-top: 8px;">
            <canvas id="sw-three-canvas"></canvas>
          </div>
        </div>
        <div class="sw-report-card">
          <strong class="sw-card-subhead">Automated Execution Timeline</strong>
          <div class="sw-vertical-timeline">
            ${(ws.timelineEvents || []).map(ev => `
              <div class="sw-vtl-row">
                <span class="wfl-status-pill ${pillClass(ev.status)}">${esc(ev.status)}</span>
                <div>
                  <div class="sw-vtl-title">Stage ${ev.stageNum}: ${esc(ev.stageName)}</div>
                  <div class="sw-vtl-detail">${esc(ev.detail)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Recommended Actions & Verification Limitations -->
      <div class="sw-report-grid-2" style="margin-top: 16px;">
        <div class="sw-report-card card-accent-green">
          <strong class="sw-card-subhead">Recommended Actions</strong>
          <ul class="sw-rec-list">
            ${(rep.recommendedActions || ['Do not click unverified links or share OTPs/PINs.', 'Report suspected Pakistani scams to PTA 9000 or FIA Cyber Crime.']).map(a => `<li>${esc(a)}</li>`).join('')}
          </ul>
        </div>
        <div class="sw-report-card">
          <strong class="sw-card-subhead">Verification &amp; Limitations</strong>
          <p class="sw-summary-p">${esc(rep.limitations || 'Analysis reflects submitted evidence without active external sandbox detonation.')}</p>
          ${ws.steps.research?.limitation ? `<p class="sw-ev-meta" style="margin-top:6px;">Research Note: ${esc(ws.steps.research.limitation)}</p>` : ''}
        </div>
      </div>

      <!-- Stage 7: Export (Optional, Never Auto-Downloaded) -->
      <div class="sw-export-section">
        <div class="sw-step-head" style="margin-bottom: 12px;">
          <div>
            <h3>Export</h3>
            <p>Optional downloads — your report is already saved in persistent history.</p>
          </div>
          <span class="wfl-status-pill ${pillClass(s7.status)}">${esc(s7.status || 'Ready')}</span>
        </div>
        <div class="sw-export-grid">
          <div class="sw-export-card">
            <h4>PDF — Graphical Report</h4>
            <p>Full graphical report with risk meter and indicator charts.</p>
            <button type="button" class="btn btn-primary btn-sm" data-swexport="pdf" ${s7.status === 'Running' ? 'disabled' : ''}>
              ${icon('download', 'icon', 14)} Export PDF
            </button>
          </div>
          <div class="sw-export-card">
            <h4>DOCX — 1-Page Executive Brief</h4>
            <p>Editable single-page Word document summary.</p>
            <button type="button" class="btn btn-primary btn-sm" data-swexport="docx" ${s7.status === 'Running' ? 'disabled' : ''}>
              ${icon('download', 'icon', 14)} Export DOCX
            </button>
          </div>
          <div class="sw-export-card">
            <h4>PPTX — 4–10 Slide Deck</h4>
            <p>Editable widescreen PowerPoint presentation.</p>
            <button type="button" class="btn btn-primary btn-sm" data-swexport="pptx" ${s7.status === 'Running' ? 'disabled' : ''}>
              ${icon('download', 'icon', 14)} Export PPTX
            </button>
          </div>
        </div>
        ${s7.lastExport ? `<div class="wfl-result-box" style="margin-top:10px;">Exported: <strong>${esc(s7.lastExport.filename)}</strong> (${esc(s7.lastExport.format.toUpperCase())})</div>` : ''}
        ${s7.error ? `<div class="wfl-error-box" style="margin-top:10px;">${esc(s7.error)}</div>` : ''}
      </div>
    </div>
  `;
}

function renderWorkspaceHistorySection(savedWorkspaces, legacyInvestigations, legacyDeliverables) {
  return `
    <div class="sw-history-section" style="margin-top: 0; padding-top: 0; border-top: none;">
      <h3>Saved Investigations &amp; Graphical Reports (${savedWorkspaces.length})</h3>
      ${savedWorkspaces.length === 0 ? `<p class="sw-muted-note">No saved workspace investigations yet. Start an investigation above to save it automatically.</p>` : `
        <div class="wfl-history-grid">
          ${savedWorkspaces.map(item => `
            <div class="wfl-history-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="sw-id-pill">${esc(item.id)}</span>
                <span class="wfl-status-pill ${pillClass(item.overallStatus)}">${esc(item.overallStatus || 'Draft')}</span>
              </div>
              <div style="font-size:0.86rem;font-weight:700;color:var(--primary-navy);">
                ${esc(item.input?.url || item.input?.message?.slice(0, 60) || 'Evidence Investigation')}
              </div>
              <div class="sw-ev-meta">${esc(item.updatedAt ? new Date(item.updatedAt).toLocaleString() : '')}</div>
              <div class="wfl-hist-actions">
                <button type="button" class="studio-hist-open-btn" data-swopen="${esc(item.id)}">Open Report</button>
                <button type="button" class="studio-del-row-btn" data-swdel="${esc(item.id)}" title="Delete">${icon('trash2', 'icon', 14)}</button>
              </div>
            </div>
          `).join('')}
        </div>
      `}
      ${(legacyInvestigations.length > 0 || legacyDeliverables.length > 0) ? `
        <div style="margin-top: 18px;">
          <h3>Preserved Legacy History (${legacyInvestigations.length} Investigations, ${legacyDeliverables.length} Deliverables)</h3>
          <div class="sw-legacy-list">
            ${legacyInvestigations.slice(0, 5).map(invItem => `
              <div class="sw-legacy-row">
                <span class="sw-id-pill">${esc(invItem.id)}</span>
                <span>${esc((invItem.inputContent || '').slice(0, 65))}</span>
                <span class="sw-source-tag">${esc(invItem.report?.verdict || 'Saved')}</span>
              </div>
            `).join('')}
            ${legacyDeliverables.slice(0, 5).map(delItem => `
              <div class="sw-legacy-row">
                <span class="sw-id-pill">${esc(delItem.id)}</span>
                <span>${esc(delItem.title || delItem.filename || 'Saved Deliverable')}</span>
                <span class="sw-source-tag">${esc((delItem.format || 'file').toUpperCase())}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}
