/**
 * MAHA AI - Mission Mode Autonomous Goal Decomposition & Tool Orchestration View
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 * Features:
 *  - Objective understanding with clarification loop
 *  - Pre-execution task plan preview
 *  - Real-time execution monitor with task status pills
 *  - Raw tool output inspector & verification tags
 *  - Structured final deliverable report with copy/export
 *  - Full history integration
 */
import { icon } from '../icons.js';
import { historyStorageService } from '../services/historyStorageService.js';

export function renderMissionModeView(missionState = {}) {
  const isExecuting = missionState.isExecuting || false;
  const currentPlan = missionState.currentPlan || null;
  const planPreview = missionState.planPreview || null;
  const activeSubtab = missionState.activeSubtab || 'active'; // 'active' | 'history'
  const allMissions = historyStorageService.getMissions();
  const requiresInput = missionState.requiresInput || false;

  return `
    <div class="mission-mode-container">
      <!-- 1. Header & Brand Bar -->
      <div class="mission-header">
        <div class="mission-badge">
          ${icon('zap', 'icon', 16)}
          <span>MISSION ORCHESTRATOR</span>
        </div>
        <h1 class="mission-heading">Autonomous Task Orchestration System</h1>
        <p class="mission-subheading">
          Deconstruct complex goals into verified milestones, execute live tools (web search, entity extraction, file processing, and Gemini reasoning), and monitor execution with full output transparency.
        </p>

        <!-- Subtab Navigation -->
        <div class="mission-subtabs-bar">
          <button type="button" class="mission-subtab-btn ${activeSubtab === 'active' ? 'active' : ''}" data-missionsubtab="active">
            ${icon('zap', 'icon', 15)}
            <span>Active Mission ${currentPlan ? `(${currentPlan.status || 'Active'})` : ''}</span>
          </button>
          <button type="button" class="mission-subtab-btn ${activeSubtab === 'history' ? 'active' : ''}" data-missionsubtab="history">
            ${icon('clock', 'icon', 15)}
            <span>Mission History (${allMissions.length})</span>
          </button>
        </div>
      </div>

      <!-- 2. Subtab Content -->
      ${activeSubtab === 'active' 
        ? renderActiveMissionSection(missionState, currentPlan, planPreview, isExecuting, requiresInput)
        : renderMissionHistorySection(missionState, allMissions)
      }
    </div>
  `;
}

function renderActiveMissionSection(missionState, currentPlan, planPreview, isExecuting, requiresInput) {
  // If user objective is underspecified, show clarification box
  if (requiresInput) {
    return `
      <div class="mission-clarification-card">
        <div class="clarification-header">
          <div class="clarification-icon-box">
            ${icon('helpCircle', 'icon', 22)}
          </div>
          <div>
            <h3 class="clarification-title">Objective Clarification Required</h3>
            <p class="clarification-desc">
              ${escapeHtml(missionState.clarificationPrompt || 'Your objective requires additional details before an execution plan can be generated.')}
            </p>
          </div>
        </div>

        <div class="mission-textarea-wrap">
          <textarea 
            id="mission-clarification-input" 
            class="mission-textarea" 
            rows="3" 
            placeholder="Paste the suspicious SMS, URL, message text, or specific parameters here..."
          >${escapeHtml(missionState.goalText || '')}</textarea>
        </div>

        <div class="clarification-actions">
          <button type="button" class="mission-cancel-clarification-btn" id="mission-cancel-clarification-btn">
            <span>Cancel</span>
          </button>
          <button type="button" class="mission-run-btn" id="mission-submit-clarification-btn">
            ${icon('zap', 'icon', 16)}
            <span>Formulate Execution Plan</span>
          </button>
        </div>
      </div>
    `;
  }

  // If a plan was formulated and is awaiting approval
  if (planPreview && !isExecuting && !currentPlan) {
    return `
      <div class="mission-plan-preview-card">
        <div class="preview-header">
          <div>
            <span class="preview-badge">EXECUTION PLAN GENERATED</span>
            <h3 class="preview-title">Proposed Task Graph (${planPreview.tasks.length} Sequential Milestones)</h3>
            <p class="preview-deliverable-type">Target Deliverable: <strong>${escapeHtml(planPreview.deliverableType)}</strong></p>
          </div>
          <div class="preview-actions">
            <button type="button" class="mission-edit-plan-btn" id="mission-edit-plan-btn">
              ${icon('edit3', 'icon', 14)} <span>Edit Goal</span>
            </button>
            <button type="button" class="mission-run-btn" id="mission-approve-plan-btn">
              ${icon('zap', 'icon', 16)} <span>Approve &amp; Execute Plan</span>
            </button>
          </div>
        </div>

        <div class="plan-preview-tasks-list">
          ${planPreview.tasks.map((task, idx) => `
            <div class="preview-task-row">
              <div class="preview-task-num">${idx + 1}</div>
              <div class="preview-task-info">
                <div class="preview-task-title-bar">
                  <span class="preview-task-name">${escapeHtml(task.title)}</span>
                  <span class="preview-tool-badge">${escapeHtml(task.tool)}</span>
                  ${task.dependsOn?.length ? `<span class="preview-dep-badge">Depends on: ${task.dependsOn.join(', ')}</span>` : ''}
                </div>
                <div class="preview-task-desc">${escapeHtml(task.desc)}</div>
                <div class="preview-task-expected">Expected Output: <em>${escapeHtml(task.expectedOutput)}</em></div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  return `
    <!-- Objective Submission Card -->
    <div class="mission-input-card">
      <div class="mission-input-title">Define Mission Objective</div>
      <div class="mission-textarea-wrap">
        <textarea 
          id="mission-goal-input" 
          class="mission-textarea" 
          rows="3" 
          placeholder="E.g.: Investigate suspicious job offer claiming Rs. 15,000 daily earnings from Amazon Pakistan with Rs. 2,500 refundable fee and 10-minute deadline..."
        >${escapeHtml(missionState.goalText || '')}</textarea>
      </div>

      <div class="mission-submit-bar">
        ${isExecuting ? `
          <button type="button" class="mission-stop-btn" id="mission-stop-btn">
            ${icon('stopCircle', 'icon', 16)}
            <span>Stop Mission</span>
          </button>
        ` : ''}
        <button type="button" class="mission-run-btn ${isExecuting ? 'running' : ''}" id="mission-start-btn" ${isExecuting ? 'disabled' : ''}>
          ${isExecuting ? `
            <span class="pulse-dot"></span>
            <span>Orchestrating Live Tools...</span>
          ` : `
            ${icon('zap', 'icon', 16)}
            <span>${currentPlan ? 'Rerun / Refine Mission' : 'Plan & Launch Mission'}</span>
          `}
        </button>
      </div>
    </div>

    <!-- Execution Milestones & Deliverables Container -->
    <div class="mission-plan-card" id="mission-plan-container">
      ${renderExecutionMonitor(currentPlan, isExecuting, missionState.expandedTasks || {})}
    </div>
  `;
}

function renderExecutionMonitor(plan, isExecuting, expandedTasks) {
  if (!plan) {
    return `
      <div class="mission-empty-state">
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#70D9E8" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 14 14"/></svg>
        <h3>No Mission Active</h3>
        <p>Enter an objective above and click <strong>Plan &amp; Launch Mission</strong> to generate an intelligent task graph with genuine tool execution.</p>
      </div>
    `;
  }

  const tasks = plan.tasks || [];
  const completedCount = tasks.filter(t => t.status === 'Completed' || t.status === 'Skipped').length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;
  
  const isHighRisk = (plan.riskScore >= 70) || (plan.verdict && plan.verdict.toUpperCase().includes('HIGH RISK'));
  const isSuspicious = (plan.riskScore >= 40 && plan.riskScore < 70) || (plan.verdict && plan.verdict.toUpperCase().includes('MEDIUM RISK'));

  return `
    <div class="mission-active-plan">
      <!-- Plan Header -->
      <div class="plan-header">
        <div class="plan-header-info">
          <div class="plan-id-tag">MISSION ID: <strong>${plan.id || 'MSN-ACTIVE'}</strong></div>
          <span class="plan-goal-label">OBJECTIVE:</span>
          <span class="plan-goal-title">${escapeHtml(plan.goal)}</span>
        </div>
        <div class="plan-header-status-box">
          <span class="plan-status-badge status-${(plan.status || 'Completed').toLowerCase()}">${plan.status || 'Completed'}</span>
        </div>
      </div>

      <!-- Real-Time Progress Bar -->
      <div class="mission-progress-container">
        <div class="mission-progress-info">
          <span>Execution Progress: <strong>${completedCount} of ${tasks.length} Tasks Finalized</strong></span>
          <span class="progress-pct">${progressPercent}%</span>
        </div>
        <div class="mission-progress-bar-track">
          <div class="mission-progress-bar-fill" style="width: ${progressPercent}%;"></div>
        </div>
      </div>

      <!-- Tasks Orchestration Timeline -->
      <div class="mission-section-heading">
        <span>Task Graph &amp; Real Tool Execution</span>
        <span class="section-sub-tag">Outputs Captured &amp; Verified</span>
      </div>

      <div class="plan-steps-timeline">
        ${tasks.map((task, idx) => {
          const statusClass = (task.status || 'Pending').toLowerCase();
          const isExpanded = Boolean(expandedTasks[task.id]);
          return `
            <div class="plan-task-card task-state-${statusClass}">
              <div class="plan-task-header">
                <div class="task-num-circle">${idx + 1}</div>
                <div class="task-header-content">
                  <div class="task-title-line">
                    <span class="task-title">${escapeHtml(task.title)}</span>
                    <span class="task-tool-tag">${escapeHtml(task.tool)}</span>
                    ${task.executionTimeMs ? `<span class="task-time-tag">${task.executionTimeMs}ms</span>` : ''}
                  </div>
                  <div class="task-desc">${escapeHtml(task.desc)}</div>
                </div>
                <div class="task-status-box">
                  <span class="task-status-pill pill-${statusClass}">
                    ${task.status === 'Running' ? '<span class="pulse-dot"></span>' : ''}
                    <span>${escapeHtml(task.status || 'Pending')}</span>
                  </span>
                </div>
              </div>

              <!-- Verification Note -->
              ${task.verificationNote ? `
                <div class="task-verification-badge ${task.verified ? 'ver-pass' : 'ver-skip'}">
                  ${task.verified ? icon('checkCircle', 'icon', 13) : icon('info', 'icon', 13)}
                  <span>${escapeHtml(task.verificationNote)}</span>
                </div>
              ` : ''}

              <!-- Raw Tool Output Accordion -->
              ${task.output ? `
                <div class="task-output-wrap">
                  <button type="button" class="task-output-toggle-btn" data-toggleoutput="${task.id}">
                    ${isExpanded ? icon('chevronUp', 'icon', 12) : icon('eye', 'icon', 12)}
                    <span>${isExpanded ? 'Hide Captured Tool Output' : 'Inspect Captured Tool Output'}</span>
                  </button>
                  ${isExpanded ? `
                    <div class="task-raw-output-box">
                      <pre><code>${escapeHtml(JSON.stringify(task.output, null, 2))}</code></pre>
                    </div>
                  ` : ''}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>

      <!-- Verdict Banner (Rendered when completed or stopped) -->
      ${plan.status === 'Completed' || plan.status === 'Stopped' ? `
        <div class="mission-verdict-banner ${isHighRisk ? 'verdict-high-risk' : isSuspicious ? 'verdict-medium-risk' : 'verdict-low-risk'}">
          <div class="verdict-banner-header">
            <div class="verdict-pill">
              ${isHighRisk ? icon('shieldAlert', 'icon', 16) : icon('shieldCheck', 'icon', 16)}
              <span>${escapeHtml(plan.verdict || 'EVALUATED')}</span>
            </div>
            <div class="verdict-score-badge">
              Risk Score: <strong>${plan.riskScore ?? 'N/A'}/100</strong> (${escapeHtml(plan.riskClassification || 'Evaluated')})
            </div>
          </div>
          <div class="verdict-summary-text">
            ${escapeHtml(plan.summary || 'Forensic analysis completed for the submitted objective.')}
          </div>
        </div>

        <!-- Verified Evidence Extracted Across Tools -->
        ${plan.evidence && plan.evidence.length > 0 ? `
          <div class="mission-section-heading">Verified Evidence Items Captured by Real Tools</div>
          <div class="mission-findings-grid">
            ${plan.evidence.map(item => `
              <div class="mission-finding-card">
                <div class="finding-type-badge">${escapeHtml(item.type)}</div>
                <div class="finding-value">${escapeHtml(item.value)}</div>
                <div class="finding-note">Captured via live execution</div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <!-- Operations Performed vs Unperformed Checks -->
        <div class="mission-transparency-grid">
          <div class="transparency-card performed-card">
            <div class="transparency-title">
              ${icon('checkCircle', 'icon', 16)}
              <span>Actual Operations Performed</span>
            </div>
            <ul class="transparency-list">
              ${(plan.operationsPerformed || [
                'Entity extraction and linguistic constraint mapping',
                'Live web search and public threat index query',
                'Gemini semantic risk evaluation and reasoning'
              ]).map(op => `<li>${escapeHtml(op)}</li>`).join('')}
            </ul>
          </div>

          <div class="transparency-card unperformed-card">
            <div class="transparency-title">
              ${icon('alertTriangle', 'icon', 16)}
              <span>Checks NOT Performed (Unconfigured Gateways)</span>
            </div>
            <ul class="transparency-list">
              ${(plan.checksNotPerformed || [
                'External Domain WHOIS / VirusTotal lookup (API not configured)',
                'PTA / Telco shortcode & carrier trace (Gateway not configured)',
                'Corporate employer registry check (SECP directory not configured)'
              ]).map(chk => `<li>${escapeHtml(chk)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <!-- Limitations & Advisory -->
        ${plan.limitations ? `
          <div class="mission-limitations-box">
            <div class="limitation-label">Investigation Scope &amp; Limitations:</div>
            <div class="limitation-text">${escapeHtml(plan.limitations)}</div>
          </div>
        ` : ''}

        <!-- Recommended Actions -->
        ${plan.recommendations && plan.recommendations.length > 0 ? `
          <div class="mission-section-heading">Recommended Actions &amp; Safety Measures</div>
          <div class="mission-actions-list">
            ${plan.recommendations.map(rec => `
              <div class="mission-action-row">
                ${icon('shield', 'icon', 14)}
                <span>${escapeHtml(rec)}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <!-- Final Deliverable Dossier Bar -->
        <div class="mission-deliverable-footer">
          <button type="button" class="mission-copy-dossier-btn" id="mission-copy-report-btn">
            ${icon('copy', 'icon', 14)}
            <span>Copy Complete Mission Deliverable</span>
          </button>
          <button type="button" class="studio-quick-export-btn" id="mission-export-studio-btn" title="Open in Creation Studio to export PDF, DOCX, XLSX, CSV, or PPTX">
            ${icon('layers', 'icon', 14)}
            <span>Export in Creation Studio</span>
          </button>
          <button type="button" class="mission-reset-btn" id="mission-reset-btn">
            ${icon('rotateCcw', 'icon', 14)}
            <span>New Mission</span>
          </button>
        </div>
        ${plan.linkedDeliverables && plan.linkedDeliverables.length > 0 ? `
          <div class="ws-linked-bar" style="margin-top: 12px;">
            <strong>Linked Creation Studio Deliverables:</strong>
            ${plan.linkedDeliverables.map(ld => `
              <button type="button" class="ws-mini-btn" data-downloadstudio="${ld.id}">
                ${icon('download', 'icon', 12)} <span>${escapeHtml(ld.fileName)} (${escapeHtml((ld.fileType || '').toUpperCase())})</span>
              </button>
            `).join('')}
          </div>
        ` : ''}
      ` : ''}
    </div>
  `;
}

function renderMissionHistorySection(missionState, allMissions) {
  const searchQuery = (missionState.searchQuery || '').toLowerCase().trim();
  const statusFilter = missionState.statusFilter || 'all';

  let filtered = allMissions.filter(m => {
    if (statusFilter !== 'all' && (m.status || '').toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }
    if (searchQuery) {
      const g = (m.goal || '').toLowerCase();
      const id = (m.id || '').toLowerCase();
      const v = (m.verdict || '').toLowerCase();
      const s = (m.summary || '').toLowerCase();
      if (!g.includes(searchQuery) && !id.includes(searchQuery) && !v.includes(searchQuery) && !s.includes(searchQuery)) {
        return false;
      }
    }
    return true;
  });

  return `
    <div class="mission-history-wrapper">
      <!-- Search, Filter & Bulk Controls Bar -->
      <div class="mission-history-toolbar">
        <div class="hist-search-box">
          ${icon('search', 'hist-search-icon', 16)}
          <input 
            type="text" 
            id="mission-history-search-input" 
            class="hist-search-input" 
            placeholder="Search saved missions by objective, ID, or findings..." 
            value="${escapeHtml(missionState.searchQuery || '')}"
          />
          ${missionState.searchQuery ? `
            <button type="button" class="hist-clear-search-btn" id="mission-clear-search-btn">
              ${icon('x', 'icon', 14)}
            </button>
          ` : ''}
        </div>

        <div class="hist-filter-group">
          <div class="hist-filter-select-wrap">
            ${icon('filter', 'hist-filter-icon', 14)}
            <select id="mission-status-filter" class="hist-filter-select">
              <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="Completed" ${statusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Running" ${statusFilter === 'Running' ? 'selected' : ''}>Running</option>
              <option value="Stopped" ${statusFilter === 'Stopped' ? 'selected' : ''}>Stopped</option>
              <option value="Failed" ${statusFilter === 'Failed' ? 'selected' : ''}>Failed</option>
            </select>
          </div>

          ${allMissions.length > 0 ? `
            <button type="button" class="hist-clear-all-btn" id="mission-clear-all-btn" title="Clear all saved missions">
              ${icon('trash2', 'icon', 14)}
              <span>Clear History</span>
            </button>
          ` : ''}
        </div>
      </div>

      <!-- History Records Feed -->
      ${filtered.length === 0 ? `
        <div class="mission-empty-state">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#70D9E8" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 14 14"/></svg>
          <h3>${allMissions.length === 0 ? 'No Saved Missions Yet' : 'No Matching Missions Found'}</h3>
          <p>${allMissions.length === 0 ? 'Launch a mission above to generate an autonomous task graph with real tool execution.' : 'Try adjusting your search query or status filter.'}</p>
        </div>
      ` : `
        <div class="mission-history-grid">
          ${filtered.map(m => renderMissionHistoryCard(m)).join('')}
        </div>
      `}
    </div>
  `;
}

function renderMissionHistoryCard(m) {
  const isHighRisk = (m.riskScore >= 70) || (m.verdict && m.verdict.toUpperCase().includes('HIGH RISK'));
  const isSuspicious = (m.riskScore >= 40 && m.riskScore < 70) || (m.verdict && m.verdict.toUpperCase().includes('MEDIUM RISK'));
  const riskClass = isHighRisk ? 'score-high' : (isSuspicious ? 'score-medium' : 'score-low');
  
  const createdDate = m.createdAt ? new Date(m.createdAt).toLocaleString([], {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
  }) : (m.updatedAt || 'Recent');

  const statusClass = (m.status || 'Completed').toLowerCase();

  return `
    <div class="mission-card-item" data-missionid="${m.id}">
      <div class="mission-card-header">
        <div class="m-card-id-block">
          <span class="m-card-id">${m.id}</span>
          <span class="m-card-date">${createdDate}</span>
        </div>
        <div class="m-card-badges">
          <span class="m-card-status status-${statusClass}">${escapeHtml(m.status || 'Completed')}</span>
          <span class="m-card-score ${riskClass}">${m.riskScore ?? 'N/A'}/100</span>
        </div>
      </div>

      <div class="mission-card-body">
        <div class="m-card-goal-label">Objective:</div>
        <div class="m-card-goal-text">${escapeHtml(m.goal || 'No goal description')}</div>
        <div class="m-card-summary">${escapeHtml(m.summary || 'Forensic analysis completed.')}</div>
      </div>

      <div class="mission-card-meta-bar">
        <span class="m-meta-pill">${(m.tasks || m.steps || []).length} Milestones</span>
        <span class="m-meta-pill">${(m.evidence || m.findings || []).length} Evidence Items</span>
        ${m.limitations ? `<span class="m-meta-pill">Scope Documented</span>` : ''}
      </div>

      <div class="mission-card-footer">
        <button type="button" class="m-open-btn" data-openmission="${m.id}">
          ${icon('eye', 'icon', 14)}
          <span>Open Full Dossier</span>
        </button>
        <button type="button" class="m-continue-btn" data-continuemission="${m.id}" title="Load and continue or rerun this mission">
          ${icon('rotateCcw', 'icon', 14)}
          <span>${m.status === 'Running' || m.status === 'Stopped' ? 'Resume' : 'Rerun'}</span>
        </button>
        <button type="button" class="m-delete-btn" data-delmission="${m.id}" title="Delete this mission record">
          ${icon('trash2', 'icon', 14)}
        </button>
      </div>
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
