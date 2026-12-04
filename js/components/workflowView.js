/**
 * MAHA AI - Intelligent Sequential Workflow View
 * Unifies Security Investigation Lab -> Mission Mode -> Creation Studio
 * with connected network pathway visualization, skip support, and persistent history.
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */
import { icon } from '../icons.js';
import { historyStorageService } from '../services/historyStorageService.js';

export function renderWorkflowView(workflowState = {}) {
  const activeSubtab = workflowState.activeSubtab || 'active'; // 'active' | 'history'
  const wf = workflowState.currentWorkflow || null;
  const allWorkflows = historyStorageService.getWorkflows();

  return `
    <div class="workflow-container">
      <div class="workflow-header">
        <div class="studio-badge">
          ${icon('activity', 'icon', 16)}
          <span>MAHA INTELLIGENT WORKFLOW</span>
        </div>
        <h1 class="studio-heading">Unified Sequential Intelligence Pipeline</h1>
        <p class="studio-subheading">
          Execute Security Investigation, Mission Mode tool orchestration, and Creation Studio deliverable export in one connected 3-stage workflow — or skip any stage transparently.
        </p>

        <div class="studio-subtabs-bar">
          <button type="button" class="studio-subtab-btn ${activeSubtab === 'active' ? 'active' : ''}" data-wflsubtab="active">
            ${icon('zap', 'icon', 15)}
            <span>Active Workflow ${wf ? `(${wf.id})` : ''}</span>
          </button>
          <button type="button" class="studio-subtab-btn ${activeSubtab === 'history' ? 'active' : ''}" data-wflsubtab="history">
            ${icon('clock', 'icon', 15)}
            <span>Workflow History (${allWorkflows.length})</span>
          </button>
        </div>
      </div>

      ${activeSubtab === 'active'
        ? renderActiveWorkflow(workflowState, wf)
        : renderWorkflowHistory(allWorkflows)
      }
    </div>
  `;
}

function renderActiveWorkflow(workflowState, wf) {
  if (!wf) {
    return `
      <div class="wfl-setup-card">
        <h2 class="wfl-setup-title">Start a New Intelligent Workflow</h2>
        <p class="wfl-setup-desc">
          Submit an objective, suspicious message, URL, screenshot, or document. MAHA will guide it through Security Investigation, Mission Mode, and Creation Studio.
        </p>

        <div class="wfl-form-grid">
          <div class="studio-field-group">
            <label class="studio-label" for="wfl-objective-input">Objective / Target Content</label>
            <textarea
              id="wfl-objective-input"
              class="studio-textarea"
              rows="4"
              placeholder="E.g.: Investigate this SMS '8171 Benazir Program Rs. 25,000 approved, send Rs. 2,000 fee to 0312-9876543 or open https://bisp-claim.top' and prepare an executive PDF report..."
            >${escapeHtml(workflowState.draftObjective || '')}</textarea>
          </div>

          <div class="wfl-meta-row">
            <div class="studio-field-group" style="flex: 1;">
              <label class="studio-label" for="wfl-type-select">Target Category</label>
              <select id="wfl-type-select" class="studio-select">
                <option value="sms" ${workflowState.inputType === 'sms' ? 'selected' : ''}>SMS / 8171 Alert</option>
                <option value="email" ${workflowState.inputType === 'email' ? 'selected' : ''}>Phishing Email</option>
                <option value="job" ${workflowState.inputType === 'job' ? 'selected' : ''}>Fake Job Offer</option>
                <option value="url" ${workflowState.inputType === 'url' ? 'selected' : ''}>Suspicious URL</option>
                <option value="financial" ${workflowState.inputType === 'financial' ? 'selected' : ''}>Banking / Wallet</option>
                <option value="general" ${workflowState.inputType === 'general' ? 'selected' : ''}>General Research / Document</option>
              </select>
            </div>

            <div class="studio-field-group" style="flex: 1;">
              <label class="studio-label">Optional Attachment (Screenshot or Text Doc)</label>
              <div class="wfl-attach-row">
                <input type="file" id="wfl-file-input" style="display: none;" accept="image/png,image/jpeg,image/webp,.txt,.md,.csv,.json" />
                <button type="button" class="studio-upload-src-btn" id="wfl-upload-btn">
                  ${icon('uploadCloud', 'icon', 14)}
                  <span>Attach File / Screenshot</span>
                </button>
                ${workflowState.attachmentName ? `<span class="studio-file-tag">${escapeHtml(workflowState.attachmentName)}</span>` : ''}
              </div>
            </div>
          </div>
        </div>

        <div class="wfl-start-actions">
          <button type="button" class="studio-primary-btn" id="wfl-launch-btn">
            ${icon('zap', 'icon', 16)}
            <span>Start Workflow at Stage 1 (Security Investigation)</span>
          </button>
          <button type="button" class="studio-secondary-btn" id="wfl-launch-skip-s1-btn">
            <span>Skip Stage 1 &amp; Start at Mission Mode</span>
          </button>
        </div>
      </div>
    `;
  }

  const s1 = wf.stages.security;
  const s2 = wf.stages.mission;
  const s3 = wf.stages.creation;

  return `
    <div class="wfl-workspace">
      <!-- Connected Three-Stage Network Pathway -->
      ${renderStagePathway(wf)}

      <div class="wfl-objective-strip">
        <div>
          <span class="ws-id-badge">${escapeHtml(wf.id)}</span>
          <strong style="margin-left: 8px; color: var(--primary-navy);">Objective:</strong>
          <span>${escapeHtml(wf.objective)}</span>
        </div>
        <button type="button" class="ws-mini-btn" id="wfl-new-btn">
          ${icon('plus', 'icon', 12)} <span>New Workflow</span>
        </button>
      </div>

      <!-- Stage 1: Security Investigation -->
      <div class="wfl-stage-card state-${s1.status.toLowerCase()}">
        <div class="wfl-stage-head">
          <div class="wfl-stage-title-group">
            <span class="wfl-stage-num">Stage 1</span>
            ${icon('shield', 'icon', 18)}
            <h3>Security Investigation</h3>
          </div>
          <span class="wfl-status-pill pill-${s1.status.toLowerCase()}">${escapeHtml(s1.status)}</span>
        </div>

        <div class="wfl-stage-body">
          ${s1.status === 'Pending' ? `
            <p class="wfl-stage-hint">Ready to analyze submitted content, extract threat indicators, and generate a forensic conclusion.</p>
            <div class="wfl-stage-actions">
              <button type="button" class="studio-primary-btn" id="wfl-run-s1-btn">${icon('shield', 'icon', 15)} Run Security Investigation</button>
              <button type="button" class="wfl-skip-btn" id="wfl-skip-s1-btn">Skip Investigation</button>
            </div>
          ` : s1.status === 'Running' ? `
            <div class="wfl-running-box"><span class="pulse-dot"></span> Executing Security Investigation Lab analysis...</div>
          ` : s1.status === 'Skipped' ? `
            <div class="wfl-skipped-box">${escapeHtml(s1.unavailableNote)}</div>
          ` : s1.status === 'Failed' ? `
            <div class="studio-error-banner">${escapeHtml(s1.error)}</div>
            <div class="wfl-stage-actions">
              <button type="button" class="studio-primary-btn" id="wfl-run-s1-btn">Retry Investigation</button>
              <button type="button" class="wfl-skip-btn" id="wfl-skip-s1-btn">Skip Investigation</button>
            </div>
          ` : `
            <div class="wfl-conclusion-box">
              <div class="wfl-conc-meta">Record ID: <code>${escapeHtml(s1.recordId)}</code></div>
              <p><strong>Conclusion:</strong> ${escapeHtml(s1.conclusion)}</p>
              ${s1.verifiedFindings.length ? `
                <div class="wfl-sublist">
                  <strong>Verified Indicators:</strong>
                  <ul>${s1.verifiedFindings.map(f => `<li>${escapeHtml(f)}</li>`).join('')}</ul>
                </div>
              ` : ''}
              ${s1.aiAssessments.length ? `
                <div class="wfl-sublist">
                  <strong>AI Assessment:</strong>
                  <ul>${s1.aiAssessments.slice(0, 4).map(a => `<li>${escapeHtml(a)}</li>`).join('')}</ul>
                </div>
              ` : ''}
            </div>
            ${wf.currentStage === 1 ? `
              <div class="wfl-stage-actions">
                <button type="button" class="studio-primary-btn" id="wfl-continue-s2-btn">
                  <span>Continue to Stage 2 (Mission Mode)</span> ${icon('arrowRight', 'icon', 15)}
                </button>
                <button type="button" class="wfl-skip-btn" id="wfl-skip-s2-btn">Skip Mission</button>
              </div>
            ` : ''}
          `}
        </div>
      </div>

      <!-- Stage 2: Mission Mode -->
      <div class="wfl-stage-card state-${s2.status.toLowerCase()}">
        <div class="wfl-stage-head">
          <div class="wfl-stage-title-group">
            <span class="wfl-stage-num">Stage 2</span>
            ${icon('zap', 'icon', 18)}
            <h3>Mission Mode</h3>
          </div>
          <span class="wfl-status-pill pill-${s2.status.toLowerCase()}">${escapeHtml(s2.status)}</span>
        </div>

        <div class="wfl-stage-body">
          ${s2.status === 'Pending' ? `
            <p class="wfl-stage-hint">
              ${s1.status === 'Completed'
                ? `Ready to orchestrate live tools using Stage 1 findings (${escapeHtml(s1.recordId)}).`
                : (s1.status === 'Skipped' ? 'Stage 1 was skipped. Ready to plan and execute Mission Mode directly from your objective.' : 'Complete or skip Stage 1 to begin Mission Mode.')}
            </p>
            ${(s1.status === 'Completed' || s1.status === 'Skipped') ? `
              <div class="wfl-stage-actions">
                <button type="button" class="studio-primary-btn" id="wfl-run-s2-btn">${icon('zap', 'icon', 15)} Execute Mission Mode</button>
                <button type="button" class="wfl-skip-btn" id="wfl-skip-s2-btn">Skip Mission</button>
              </div>
            ` : ''}
          ` : s2.status === 'Running' ? `
            <div class="wfl-running-box">
              <span class="pulse-dot"></span>
              <span>Orchestrating live tools (${(s2.plan?.tasks || []).filter(t => t.status === 'Completed').length}/${(s2.plan?.tasks || []).length} tasks completed)...</span>
            </div>
            ${s2.plan ? renderMissionTasksMini(s2.plan) : ''}
          ` : s2.status === 'Skipped' ? `
            <div class="wfl-skipped-box">${escapeHtml(s2.unavailableNote)}</div>
          ` : s2.status === 'Failed' ? `
            <div class="studio-error-banner">${escapeHtml(s2.error)}</div>
            <div class="wfl-stage-actions">
              <button type="button" class="studio-primary-btn" id="wfl-run-s2-btn">Retry Mission</button>
              <button type="button" class="wfl-skip-btn" id="wfl-skip-s2-btn">Skip Mission</button>
            </div>
          ` : `
            <div class="wfl-conclusion-box">
              <div class="wfl-conc-meta">Mission ID: <code>${escapeHtml(s2.recordId)}</code></div>
              <p><strong>Conclusion:</strong> ${escapeHtml(s2.conclusion)}</p>
              ${s2.plan ? renderMissionTasksMini(s2.plan) : ''}
            </div>
            ${wf.currentStage <= 2 ? `
              <div class="wfl-stage-actions">
                <button type="button" class="studio-primary-btn" id="wfl-continue-s3-btn">
                  <span>Continue to Stage 3 (Creation Studio)</span> ${icon('arrowRight', 'icon', 15)}
                </button>
                <button type="button" class="wfl-skip-btn" id="wfl-skip-s3-btn">Skip Creation</button>
              </div>
            ` : ''}
          `}
        </div>
      </div>

      <!-- Stage 3: Creation Studio -->
      <div class="wfl-stage-card state-${s3.status.toLowerCase()}">
        <div class="wfl-stage-head">
          <div class="wfl-stage-title-group">
            <span class="wfl-stage-num">Stage 3</span>
            ${icon('layers', 'icon', 18)}
            <h3>Creation Studio</h3>
          </div>
          <span class="wfl-status-pill pill-${s3.status.toLowerCase()}">${escapeHtml(s3.status)}</span>
        </div>

        <div class="wfl-stage-body">
          ${s3.status === 'Pending' ? `
            <p class="wfl-stage-hint">Package available investigation and mission results into a validated deliverable.</p>
            ${(s2.status === 'Completed' || s2.status === 'Skipped') ? `
              <div class="wfl-s3-controls">
                <select id="wfl-export-format-select" class="studio-select" style="max-width: 210px;">
                  <option value="pdf" ${s3.format === 'pdf' ? 'selected' : ''}>PDF Investigation Report</option>
                  <option value="docx" ${s3.format === 'docx' ? 'selected' : ''}>DOCX Report</option>
                  <option value="pptx" ${s3.format === 'pptx' ? 'selected' : ''}>PPTX Presentation</option>
                  <option value="xlsx" ${s3.format === 'xlsx' ? 'selected' : ''}>XLSX Data Workbook</option>
                  <option value="csv" ${s3.format === 'csv' ? 'selected' : ''}>CSV Table</option>
                  <option value="md" ${s3.format === 'md' ? 'selected' : ''}>Markdown Summary</option>
                </select>
                <input type="text" id="wfl-export-filename-input" class="studio-input" style="max-width: 260px;" value="${escapeHtml(s3.filename || '')}" placeholder="Deliverable filename..." />
              </div>
              <div class="wfl-stage-actions">
                <button type="button" class="studio-export-main-btn" id="wfl-run-s3-btn">${icon('download', 'icon', 15)} Generate &amp; Download Deliverable</button>
                <button type="button" class="wfl-skip-btn" id="wfl-skip-s3-btn">Skip Creation</button>
              </div>
            ` : ''}
          ` : s3.status === 'Running' ? `
            <div class="wfl-running-box"><span class="pulse-dot"></span> Generating and validating ${escapeHtml((s3.format || 'pdf').toUpperCase())} deliverable...</div>
          ` : s3.status === 'Skipped' ? `
            <div class="wfl-skipped-box">${escapeHtml(s3.unavailableNote)}</div>
          ` : s3.status === 'Failed' ? `
            <div class="studio-error-banner">${escapeHtml(s3.error)}</div>
            <div class="wfl-stage-actions">
              <button type="button" class="studio-primary-btn" id="wfl-run-s3-btn">Retry Creation</button>
              <button type="button" class="wfl-skip-btn" id="wfl-skip-s3-btn">Skip Creation</button>
            </div>
          ` : `
            <div class="studio-success-banner">
              <div class="studio-success-head">
                ${icon('checkCircle', 'icon', 16)}
                <strong>${escapeHtml(s3.conclusion)}</strong>
              </div>
              ${s3.deliverable ? `
                <div style="margin-top: 8px;">
                  <button type="button" class="ws-mini-btn" data-downloadstudio="${s3.deliverable.id}">
                    ${icon('download', 'icon', 13)} <span>Download ${escapeHtml(s3.deliverable.fileName)}</span>
                  </button>
                </div>
              ` : ''}
            </div>
          `}
        </div>
      </div>

      <!-- Final Workflow Summary -->
      ${wf.summary ? renderWorkflowSummaryCard(wf) : ''}
    </div>
  `;
}

function renderStagePathway(wf) {
  const s1 = wf.stages.security;
  const s2 = wf.stages.mission;
  const s3 = wf.stages.creation;

  const conn12 = s1.status === 'Completed' ? 'active' : (s1.status === 'Skipped' ? 'bypassed' : (s1.status === 'Running' ? 'flowing' : 'idle'));
  const conn23 = s2.status === 'Completed' ? 'active' : (s2.status === 'Skipped' ? 'bypassed' : (s2.status === 'Running' ? 'flowing' : 'idle'));

  return `
    <div class="wfl-pathway-card" aria-label="Workflow Stage Progress">
      <div class="wfl-node node-${s1.status.toLowerCase()}">
        <div class="wfl-node-circle">${icon('shield', 'icon', 16)}</div>
        <div class="wfl-node-text">
          <span class="wfl-node-label">1. Security Investigation</span>
          <span class="wfl-node-state">${escapeHtml(s1.status)}</span>
        </div>
      </div>

      <div class="wfl-connector conn-${conn12}">
        <span class="wfl-conn-line"></span>
        <span class="wfl-conn-pulse"></span>
      </div>

      <div class="wfl-node node-${s2.status.toLowerCase()}">
        <div class="wfl-node-circle">${icon('zap', 'icon', 16)}</div>
        <div class="wfl-node-text">
          <span class="wfl-node-label">2. Mission Mode</span>
          <span class="wfl-node-state">${escapeHtml(s2.status)}</span>
        </div>
      </div>

      <div class="wfl-connector conn-${conn23}">
        <span class="wfl-conn-line"></span>
        <span class="wfl-conn-pulse"></span>
      </div>

      <div class="wfl-node node-${s3.status.toLowerCase()}">
        <div class="wfl-node-circle">${icon('layers', 'icon', 16)}</div>
        <div class="wfl-node-text">
          <span class="wfl-node-label">3. Creation Studio</span>
          <span class="wfl-node-state">${escapeHtml(s3.status)}</span>
        </div>
      </div>
    </div>
  `;
}

function renderMissionTasksMini(plan) {
  return `
    <div class="wfl-mini-tasks">
      ${(plan.tasks || []).map(t => `
        <div class="wfl-mini-task-row">
          <span class="wfl-task-dot dot-${(t.status || 'Pending').toLowerCase()}"></span>
          <span class="wfl-task-name">${escapeHtml(t.title)}</span>
          <span class="wfl-task-tool">${escapeHtml(t.tool)}</span>
          <span class="wfl-task-st">${escapeHtml(t.status)}</span>
        </div>
      `).join('')}
    </div>
  `;
}

function renderWorkflowSummaryCard(wf) {
  const sum = wf.summary;
  return `
    <div class="wfl-summary-card">
      <div class="wfl-summary-head">
        <h3>Workflow Completion Summary</h3>
        <span class="wfl-status-pill pill-${sum.overallStatus === 'Completed' ? 'completed' : 'skipped'}">${escapeHtml(sum.overallStatus)}</span>
      </div>
      <div class="wfl-summary-grid">
        <div class="wfl-sum-item"><strong>Original Objective:</strong> ${escapeHtml(sum.objective)}</div>
        <div class="wfl-sum-item"><strong>Investigation Conclusion:</strong> ${escapeHtml(sum.investigationConclusion)}</div>
        <div class="wfl-sum-item"><strong>Mission Conclusion:</strong> ${escapeHtml(sum.missionConclusion)}</div>
        <div class="wfl-sum-item"><strong>Creation Result:</strong> ${escapeHtml(sum.creationResult)}</div>
        ${sum.skippedStages.length ? `<div class="wfl-sum-item"><strong>Skipped Stages:</strong> ${escapeHtml(sum.skippedStages.join(', '))}</div>` : ''}
        ${sum.limitations.length ? `<div class="wfl-sum-item"><strong>Errors &amp; Limitations:</strong> ${escapeHtml(sum.limitations.join(' | '))}</div>` : ''}
      </div>
    </div>
  `;
}

function renderWorkflowHistory(allWorkflows) {
  if (!allWorkflows.length) {
    return `
      <div class="studio-empty-editor">
        ${icon('activity', 'icon', 40)}
        <h3>No Saved Workflows Yet</h3>
        <p>Run a sequential workflow from the Active Workflow tab to inspect saved stages and deliverables here.</p>
      </div>
    `;
  }

  return `
    <div class="studio-history-grid">
      ${allWorkflows.map(w => `
        <div class="studio-hist-card">
          <div class="studio-hist-head">
            <span class="ws-id-badge">${escapeHtml(w.id)}</span>
            <span class="wfl-status-pill pill-${(w.overallStatus || 'completed').toLowerCase().replace(/[^a-z]/g, '')}">${escapeHtml(w.overallStatus)}</span>
          </div>
          <div class="studio-hist-filename">${escapeHtml((w.objective || '').slice(0, 72))}</div>
          <div class="studio-hist-meta">
            S1: ${escapeHtml(w.stages?.security?.status || 'Pending')} &bull;
            S2: ${escapeHtml(w.stages?.mission?.status || 'Pending')} &bull;
            S3: ${escapeHtml(w.stages?.creation?.status || 'Pending')}
          </div>
          <div class="studio-hist-date">${w.createdAt ? new Date(w.createdAt).toLocaleString() : 'Recent'}</div>
          <div class="studio-hist-actions">
            <button type="button" class="studio-hist-open-btn" data-openworkflow="${w.id}">
              ${icon('eye', 'icon', 13)} <span>Open Workflow</span>
            </button>
            <button type="button" class="studio-del-row-btn" data-delworkflow="${w.id}" title="Delete workflow">
              ${icon('trash2', 'icon', 13)}
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
