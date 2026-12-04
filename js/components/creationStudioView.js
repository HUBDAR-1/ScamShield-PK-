/**
 * MAHA AI - Deliverable Creation Studio & Multi-Format Export View
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 * Capabilities:
 *  - Documents (PDF, DOCX, Markdown): Reports, Research, Proposals, Docs, Meetings, Study Notes, Formal Letters
 *  - Spreadsheets (XLSX, CSV): Multi-sheet workbooks with formulas & structured data tables
 *  - Presentations (PPTX): Widescreen slides with titles, bullets, tables & speaker notes
 *  - Code & Technical Files: Language-validated source files, README, specs & safe config templates
 *  - Unified Connections: Assistant, Mission Mode, Deep Research, Document Intelligence & Security Lab
 *  - Full Persistence & IndexedDB Binary Cache History
 */
import { icon } from '../icons.js';
import { store } from '../store.js';
import { historyStorageService } from '../services/historyStorageService.js';
import {
  STUDIO_CATEGORIES,
  CODE_EXTENSIONS,
  creationStudioService,
  sanitizeClientFilename
} from '../services/creationStudioService.js';

export function renderCreationStudioView(studioState = {}) {
  const activeSubtab = studioState.activeSubtab || 'workbench'; // 'workbench' | 'history'
  const deliverables = historyStorageService.getDeliverables();

  return `
    <div class="studio-container">
      <!-- 1. Studio Header Bar -->
      <div class="studio-header">
        <div class="studio-badge">
          ${icon('layers', 'icon', 16)}
          <span>MAHA CREATION STUDIO</span>
        </div>
        <h1 class="studio-heading">Deliverable Creation &amp; Export Studio</h1>
        <p class="studio-subheading">
          Transform AI research, Mission Mode findings, Security Lab dossiers, and Document Intelligence insights into professionally formatted, validated PDF, DOCX, XLSX, CSV, PPTX, and Technical deliverables.
        </p>

        <!-- Subtab Navigation -->
        <div class="studio-subtabs-bar">
          <button type="button" class="studio-subtab-btn ${activeSubtab === 'workbench' ? 'active' : ''}" data-studiosubtab="workbench">
            ${icon('edit3', 'icon', 15)}
            <span>Creation Workbench</span>
          </button>
          <button type="button" class="studio-subtab-btn ${activeSubtab === 'history' ? 'active' : ''}" data-studiosubtab="history">
            ${icon('clock', 'icon', 15)}
            <span>Saved Deliverables (${deliverables.length})</span>
          </button>
        </div>
      </div>

      <!-- 2. Subtab Body -->
      ${activeSubtab === 'workbench'
        ? renderStudioWorkbench(studioState)
        : renderStudioHistory(studioState, deliverables)
      }
    </div>
  `;
}

function renderStudioWorkbench(studioState) {
  const categoryId = studioState.category || 'document';
  const catObj = STUDIO_CATEGORIES.find(c => c.id === categoryId) || STUDIO_CATEGORIES[0];
  const templateId = studioState.templateId || catObj.templates[0].id;
  const format = studioState.format || catObj.formats[0];
  const codeExt = studioState.codeExt || '.py';
  const caps = studioState.capabilities || { pdf: true, docx: true, xlsx: true, csv: true, pptx: true, md: true, code: true };

  const isGenerating = studioState.isGenerating || false;
  const isExporting = studioState.isExporting || false;
  const draft = studioState.draft || null;
  const lastExport = studioState.lastExport || null;
  const errorMsg = studioState.errorMsg || '';

  const missions = historyStorageService.getMissions();
  const investigations = historyStorageService.getInvestigations();
  const researchList = historyStorageService.getResearchRecords();
  const docIntelList = historyStorageService.getDocIntelRecords();
  const sessions = (store.getState().chatSessions || []).filter(s => s.messages && s.messages.length > 0);

  const previewFilename = sanitizeClientFilename(
    studioState.filename || (draft ? draft.title : 'maha_deliverable'),
    format,
    codeExt
  );

  return `
    <div class="studio-workbench-grid">
      <!-- LEFT COLUMN: Blueprint, Source Material & Module Connections -->
      <div class="studio-config-col">
        <!-- Card 1: Category & Format Selection -->
        <div class="studio-card">
          <div class="studio-card-title-row">
            <span class="studio-card-title">1. Select Deliverable Category &amp; Format</span>
          </div>

          <div class="studio-category-pills">
            ${STUDIO_CATEGORIES.map(c => `
              <button type="button" class="studio-cat-btn ${c.id === categoryId ? 'active' : ''}" data-studiocat="${c.id}">
                <span>${c.label}</span>
              </button>
            `).join('')}
          </div>
          <p class="studio-cat-desc">${escapeHtml(catObj.description)}</p>

          <div class="studio-field-row">
            <div class="studio-field-group">
              <label class="studio-label" for="studio-template-select">Deliverable Template</label>
              <select id="studio-template-select" class="studio-select">
                ${catObj.templates.map(t => `
                  <option value="${t.id}" ${t.id === templateId ? 'selected' : ''}>${escapeHtml(t.label)}</option>
                `).join('')}
              </select>
            </div>
          </div>

          <div class="studio-field-group" style="margin-top: 12px;">
            <label class="studio-label">Output Format (Only Verified Formats Active)</label>
            <div class="studio-format-pills">
              ${catObj.formats.map(f => {
                const available = caps[f] !== false;
                return `
                  <button type="button"
                    class="studio-format-btn ${f === format ? 'active' : ''} ${!available ? 'unavailable' : ''}"
                    data-studioformat="${f}"
                    ${!available ? 'disabled title="Format unavailable on server"' : ''}
                  >
                    <span>${f.toUpperCase()}</span>
                    ${!available ? '<span class="unavail-tag">Unavailable</span>' : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          ${format === 'code' ? `
            <div class="studio-field-group" style="margin-top: 12px;">
              <label class="studio-label" for="studio-code-ext-select">Code / Config File Extension</label>
              <select id="studio-code-ext-select" class="studio-select">
                ${CODE_EXTENSIONS.map(ce => `
                  <option value="${ce.ext}" ${ce.ext === codeExt ? 'selected' : ''}>${escapeHtml(ce.label)}</option>
                `).join('')}
              </select>
            </div>
          ` : ''}
        </div>

        <!-- Card 2: Connected MAHA Sources & Prompt -->
        <div class="studio-card">
          <div class="studio-card-title-row">
            <span class="studio-card-title">2. Connect Source Data &amp; Instructions</span>
            ${studioState.sourceModule && studioState.sourceModule !== 'Creation Studio' ? `
              <span class="studio-source-pill">
                ${icon('checkCircle', 'icon', 12)}
                <span>${escapeHtml(studioState.sourceModule)}${studioState.sourceRecordId ? ` (${escapeHtml(studioState.sourceRecordId)})` : ''}</span>
              </span>
            ` : ''}
          </div>

          <!-- Module Import Pickers -->
          <div class="studio-module-importers">
            <div class="studio-importer-item">
              <label class="studio-mini-label">Import Security Lab Dossier</label>
              <div class="studio-importer-row">
                <select id="studio-import-sec-select" class="studio-select-sm">
                  <option value="">-- Select Investigation (${investigations.length}) --</option>
                  ${investigations.map(inv => `
                    <option value="${inv.id}" ${studioState.sourceRecordId === inv.id ? 'selected' : ''}>
                      ${inv.id} | ${(inv.report?.verdict || 'Report')} (${inv.report?.riskScore ?? 0}/100)
                    </option>
                  `).join('')}
                </select>
                <button type="button" class="studio-import-btn" id="studio-load-sec-btn">Load</button>
              </div>
            </div>

            <div class="studio-importer-item">
              <label class="studio-mini-label">Import Mission Mode Report</label>
              <div class="studio-importer-row">
                <select id="studio-import-msn-select" class="studio-select-sm">
                  <option value="">-- Select Mission (${missions.length}) --</option>
                  ${missions.map(m => `
                    <option value="${m.id}" ${studioState.sourceRecordId === m.id ? 'selected' : ''}>
                      ${m.id} | ${(m.goal || '').slice(0, 38)}...
                    </option>
                  `).join('')}
                </select>
                <button type="button" class="studio-import-btn" id="studio-load-msn-btn">Load</button>
              </div>
            </div>

            <div class="studio-importer-item">
              <label class="studio-mini-label">Import Assistant Consultation</label>
              <div class="studio-importer-row">
                <select id="studio-import-chat-select" class="studio-select-sm">
                  <option value="">-- Select Chat Session (${sessions.length}) --</option>
                  ${sessions.map(s => `
                    <option value="${s.id}" ${studioState.sourceRecordId === s.id ? 'selected' : ''}>
                      ${escapeHtml(s.title || 'Chat')} (${s.messages.length} msgs)
                    </option>
                  `).join('')}
                </select>
                <button type="button" class="studio-import-btn" id="studio-load-chat-btn">Load</button>
              </div>
            </div>

            <div class="studio-importer-item">
              <label class="studio-mini-label">Import Deep Research Findings</label>
              <div class="studio-importer-row">
                <select id="studio-import-res-select" class="studio-select-sm">
                  <option value="">-- Select Research (${researchList.length}) --</option>
                  ${researchList.map(r => `
                    <option value="${r.id}" ${studioState.sourceRecordId === r.id ? 'selected' : ''}>
                      ${r.id} | ${escapeHtml((r.query || '').slice(0, 34))}
                    </option>
                  `).join('')}
                </select>
                <button type="button" class="studio-import-btn" id="studio-load-res-btn">Load</button>
              </div>
            </div>

            <div class="studio-importer-item">
              <label class="studio-mini-label">Import Document Intelligence Record</label>
              <div class="studio-importer-row">
                <select id="studio-import-doc-select" class="studio-select-sm">
                  <option value="">-- Select Document (${docIntelList.length}) --</option>
                  ${docIntelList.map(d => `
                    <option value="${d.id}" ${studioState.sourceRecordId === d.id ? 'selected' : ''}>
                      ${d.id} | ${escapeHtml((d.fileName || '').slice(0, 34))}
                    </option>
                  `).join('')}
                </select>
                <button type="button" class="studio-import-btn" id="studio-load-doc-btn">Load</button>
              </div>
            </div>

            <!-- Upload Document Intelligence Source File -->
            <div class="studio-importer-item">
              <label class="studio-mini-label">Document Intelligence File Input (.txt, .md, .csv, .json)</label>
              <div class="studio-importer-row">
                <input type="file" id="studio-source-file-input" style="display: none;" accept=".txt,.md,.csv,.json,.log,.py,.js" />
                <button type="button" class="studio-upload-src-btn" id="studio-upload-src-btn">
                  ${icon('uploadCloud', 'icon', 14)}
                  <span>Load Source File</span>
                </button>
                ${studioState.uploadedFileName ? `<span class="studio-file-tag">${escapeHtml(studioState.uploadedFileName)}</span>` : ''}
              </div>
            </div>
          </div>

          <div class="studio-field-group" style="margin-top: 12px;">
            <label class="studio-label" for="studio-instruction-input">Deliverable Instructions</label>
            <textarea
              id="studio-instruction-input"
              class="studio-textarea"
              rows="3"
              placeholder="Describe the deliverable you want (e.g., Executive risk report summarizing extracted URLs, or 5-slide briefing presentation with speaker notes)..."
            >${escapeHtml(studioState.instruction || '')}</textarea>
          </div>

          <div class="studio-field-group" style="margin-top: 10px;">
            <label class="studio-label" for="studio-source-input">Source Material (Preserved Verbatim — Zero Hallucinated Facts)</label>
            <textarea
              id="studio-source-input"
              class="studio-textarea"
              rows="4"
              placeholder="Paste raw text, tables, notes, or load from Security Lab / Mission Mode / Assistant above..."
            >${escapeHtml(studioState.sourceText || '')}</textarea>
          </div>

          <label class="studio-checkbox-row">
            <input type="checkbox" id="studio-deep-research-chk" ${studioState.runDeepResearch ? 'checked' : ''} />
            <span>Run live Deep Research web lookup before structuring deliverable</span>
          </label>

          <div class="studio-gen-actions">
            <button type="button" class="studio-secondary-btn" id="studio-quick-convert-btn" title="Convert loaded source material cleanly without waiting for AI">
              ${icon('zap', 'icon', 14)}
              <span>Direct Source Convert</span>
            </button>
            <button type="button" class="studio-primary-btn ${isGenerating ? 'loading' : ''}" id="studio-generate-btn" ${isGenerating ? 'disabled' : ''}>
              ${isGenerating ? `
                <span class="pulse-dot"></span>
                <span>Structuring Content...</span>
              ` : `
                ${icon('sparkles', 'icon', 15)}
                <span>AI Generate Draft</span>
              `}
            </button>
          </div>
        </div>
      </div>

      <!-- RIGHT COLUMN: Interactive Deliverable Editor, Validation & Download -->
      <div class="studio-editor-col">
        <div class="studio-card studio-editor-card">
          <div class="studio-editor-topbar">
            <div>
              <span class="studio-card-title">3. Review, Edit &amp; Export Validated Deliverable</span>
              <div class="studio-file-preview-meta">
                Target File: <code>${escapeHtml(previewFilename)}</code>
              </div>
            </div>

            <div class="studio-export-controls">
              <input
                type="text"
                id="studio-filename-input"
                class="studio-filename-input"
                value="${escapeHtml(studioState.filename || (draft ? draft.title : 'maha_deliverable'))}"
                placeholder="Deliverable filename..."
              />
              <button type="button" class="studio-export-main-btn ${isExporting ? 'loading' : ''}" id="studio-export-btn" ${(!draft || isExporting || caps[format] === false) ? 'disabled' : ''}>
                ${isExporting ? `
                  <span class="pulse-dot"></span>
                  <span>Validating...</span>
                ` : `
                  ${icon('download', 'icon', 15)}
                  <span>Export ${format.toUpperCase()}</span>
                `}
              </button>
            </div>
          </div>

          ${errorMsg ? `
            <div class="studio-error-banner">
              <strong>Creation Studio Notice:</strong> ${escapeHtml(errorMsg)}
            </div>
          ` : ''}

          ${lastExport ? `
            <div class="studio-success-banner">
              <div class="studio-success-head">
                ${icon('checkCircle', 'icon', 16)}
                <strong>Validated &amp; Exported: ${escapeHtml(lastExport.fileName)}</strong>
                <span class="studio-size-badge">${Math.max(1, Math.round((lastExport.sizeBytes || 0) / 1024 * 10) / 10)} KB</span>
              </div>
              <div class="studio-success-detail">
                ${escapeHtml(lastExport.validationSummary || 'Structural validation passed.')}
                &bull; Record ID: <code>${escapeHtml(lastExport.id)}</code>
              </div>
            </div>
          ` : ''}

          ${!draft ? renderEmptyEditorState() : renderDraftEditor(draft, categoryId, format)}
        </div>
      </div>
    </div>
  `;
}

function renderEmptyEditorState() {
  return `
    <div class="studio-empty-editor">
      <div class="empty-graphic-box">
        ${icon('fileText', 'icon', 42)}
      </div>
      <h3>Creation Studio Canvas Ready</h3>
      <p>
        Load findings from <strong>Security Lab</strong>, <strong>Mission Mode</strong>, or <strong>General Assistant</strong> on the left — or enter custom instructions and click <strong>AI Generate Draft</strong> (or <strong>Direct Source Convert</strong>) to edit and export real deliverables.
      </p>
      <div class="studio-format-showcase">
        <span class="fmt-chip">PDF</span>
        <span class="fmt-chip">DOCX</span>
        <span class="fmt-chip">XLSX</span>
        <span class="fmt-chip">CSV</span>
        <span class="fmt-chip">PPTX</span>
        <span class="fmt-chip">CODE / MD</span>
      </div>
    </div>
  `;
}

function renderDraftEditor(draft, categoryId, format) {
  const sections = draft.sections || [];
  const slides = draft.slides || [];
  const sp = draft.spreadsheet || { sheetName: 'Primary Data', columns: ['Item', 'Value'], rows: [] };
  const codeObj = draft.code || { filename: 'deliverable.py', language: 'python', content: '' };

  return `
    <div class="studio-editor-body">
      <!-- Common Header Fields -->
      <div class="studio-edit-meta-grid">
        <div class="studio-field-group">
          <label class="studio-mini-label">Deliverable Title</label>
          <input type="text" id="studio-draft-title" class="studio-input" value="${escapeHtml(draft.title || '')}" />
        </div>
        <div class="studio-field-group">
          <label class="studio-mini-label">Subtitle / Tagline</label>
          <input type="text" id="studio-draft-subtitle" class="studio-input" value="${escapeHtml(draft.subtitle || '')}" />
        </div>
      </div>

      ${(format !== 'code' && categoryId !== 'code') ? `
        <div class="studio-field-group" style="margin-top: 10px;">
          <label class="studio-mini-label">Executive Summary</label>
          <textarea id="studio-draft-summary" class="studio-textarea" rows="3">${escapeHtml(draft.executiveSummary || '')}</textarea>
        </div>
      ` : ''}

      <!-- Category-Specific Interactive Editor -->
      ${(format === 'code' || (categoryId === 'code' && format !== 'pdf' && format !== 'docx')) ? `
        <div class="studio-code-editor-wrap">
          <div class="studio-section-bar">
            <span class="studio-mini-label">Source Code / Technical Content (${escapeHtml(codeObj.language || 'text')})</span>
          </div>
          <textarea id="studio-draft-code" class="studio-code-textarea" rows="16">${escapeHtml(codeObj.content || '')}</textarea>
        </div>
      ` : (categoryId === 'spreadsheet' || format === 'xlsx' || format === 'csv') ? `
        <div class="studio-spreadsheet-editor">
          <div class="studio-section-bar">
            <span class="studio-mini-label">Spreadsheet Grid (${escapeHtml(sp.sheetName || 'Primary Data')})</span>
            <button type="button" class="studio-mini-add-btn" id="studio-add-row-btn">
              ${icon('plus', 'icon', 12)} <span>Add Row</span>
            </button>
          </div>
          <div class="studio-field-group" style="margin-bottom: 8px;">
            <label class="studio-mini-label">Column Headers (comma-separated)</label>
            <input type="text" id="studio-sheet-columns" class="studio-input" value="${escapeHtml((sp.columns || []).join(', '))}" />
          </div>
          <div class="studio-table-scroll">
            <table class="studio-edit-table">
              <thead>
                <tr>
                  ${(sp.columns || []).map(c => `<th>${escapeHtml(c)}</th>`).join('')}
                  <th style="width: 44px;">Del</th>
                </tr>
              </thead>
              <tbody>
                ${(sp.rows || []).map((row, rIdx) => `
                  <tr>
                    ${(sp.columns || []).map((_, cIdx) => `
                      <td>
                        <input type="text"
                          class="studio-cell-input"
                          data-cellrow="${rIdx}"
                          data-cellcol="${cIdx}"
                          value="${escapeHtml(String((row && row[cIdx] !== undefined) ? row[cIdx] : ''))}"
                        />
                      </td>
                    `).join('')}
                    <td>
                      <button type="button" class="studio-del-row-btn" data-delrow="${rIdx}" title="Delete row">
                        ${icon('x', 'icon', 12)}
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : (categoryId === 'presentation' || format === 'pptx') ? `
        <div class="studio-slides-editor">
          <div class="studio-section-bar">
            <span class="studio-mini-label">Presentation Slides (${slides.length} Content Slides + Auto Cover Slide)</span>
            <button type="button" class="studio-mini-add-btn" id="studio-add-slide-btn">
              ${icon('plus', 'icon', 12)} <span>Add Slide</span>
            </button>
          </div>
          ${slides.map((sl, sIdx) => `
            <div class="studio-slide-edit-card">
              <div class="studio-slide-card-head">
                <span class="slide-num-pill">Slide ${sIdx + 2}</span>
                <input type="text" class="studio-input slide-title-inp" data-slidetitle="${sIdx}" value="${escapeHtml(sl.title || '')}" placeholder="Slide title..." />
                <button type="button" class="studio-del-row-btn" data-delslide="${sIdx}" title="Remove slide">
                  ${icon('trash2', 'icon', 13)}
                </button>
              </div>
              ${sl.table ? `
                <div class="studio-slide-table-note">
                  Structured Table Embedded: ${(sl.table.columns || []).join(' | ')} (${(sl.table.rows || []).length} rows)
                </div>
              ` : `
                <label class="studio-mini-label">Bullet Points (one per line)</label>
                <textarea class="studio-textarea slide-bullets-inp" data-slidebullets="${sIdx}" rows="3">${escapeHtml((sl.bullets || []).join('\n'))}</textarea>
              `}
              <label class="studio-mini-label" style="margin-top: 6px;">Speaker Notes</label>
              <textarea class="studio-textarea slide-notes-inp" data-slidenotes="${sIdx}" rows="2">${escapeHtml(sl.notes || '')}</textarea>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="studio-doc-sections-editor">
          <div class="studio-section-bar">
            <span class="studio-mini-label">Document Sections (${sections.length})</span>
            <button type="button" class="studio-mini-add-btn" id="studio-add-section-btn">
              ${icon('plus', 'icon', 12)} <span>Add Section</span>
            </button>
          </div>
          ${sections.map((sec, idx) => `
            <div class="studio-sec-edit-card">
              <div class="studio-sec-card-head">
                <span class="sec-num-pill">Section ${idx + 1}</span>
                <input type="text" class="studio-input" data-secheading="${idx}" value="${escapeHtml(sec.heading || '')}" placeholder="Section Heading..." />
                <button type="button" class="studio-del-row-btn" data-delsection="${idx}" title="Remove section">
                  ${icon('trash2', 'icon', 13)}
                </button>
              </div>
              <label class="studio-mini-label">Paragraph Body</label>
              <textarea class="studio-textarea" data-secparas="${idx}" rows="3">${escapeHtml((sec.paragraphs || []).join('\n\n'))}</textarea>
              <label class="studio-mini-label" style="margin-top: 6px;">Bullet Points (one per line)</label>
              <textarea class="studio-textarea" data-secbullets="${idx}" rows="2">${escapeHtml((sec.bullets || []).join('\n'))}</textarea>
            </div>
          `).join('')}

          ${(draft.tables && draft.tables.length > 0) ? `
            <div class="studio-tables-preview">
              <span class="studio-mini-label">Attached Data Tables Preserved in Export (${draft.tables.length})</span>
              ${draft.tables.map(t => `
                <div class="studio-tbl-preview-box">
                  <strong>${escapeHtml(t.title || 'Data Table')}</strong> — ${(t.columns || []).length} columns x ${(t.rows || []).length} rows
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `}
    </div>
  `;
}

function renderStudioHistory(studioState, deliverables) {
  const q = (studioState.historySearch || '').toLowerCase().trim();
  const fmtFilter = (studioState.historyFormat || 'all').toLowerCase();

  const filtered = deliverables.filter(d => {
    if (fmtFilter !== 'all' && (d.fileType || '').toLowerCase() !== fmtFilter) return false;
    if (q) {
      const fn = (d.fileName || '').toLowerCase();
      const src = (d.sourceModule || '').toLowerCase();
      const sid = (d.sourceRecordId || '').toLowerCase();
      const val = (d.validationSummary || '').toLowerCase();
      if (!fn.includes(q) && !src.includes(q) && !sid.includes(q) && !val.includes(q)) return false;
    }
    return true;
  });

  return `
    <div class="studio-history-wrapper">
      <div class="studio-history-toolbar">
        <div class="hist-search-box">
          ${icon('search', 'hist-search-icon', 15)}
          <input
            type="text"
            id="studio-history-search-input"
            class="hist-search-input"
            placeholder="Search saved deliverables by filename, source module, or ID..."
            value="${escapeHtml(studioState.historySearch || '')}"
          />
        </div>
        <div class="hist-filter-group">
          <select id="studio-history-format-filter" class="hist-filter-select">
            <option value="all" ${fmtFilter === 'all' ? 'selected' : ''}>All Formats</option>
            <option value="pdf" ${fmtFilter === 'pdf' ? 'selected' : ''}>PDF</option>
            <option value="docx" ${fmtFilter === 'docx' ? 'selected' : ''}>DOCX</option>
            <option value="xlsx" ${fmtFilter === 'xlsx' ? 'selected' : ''}>XLSX</option>
            <option value="csv" ${fmtFilter === 'csv' ? 'selected' : ''}>CSV</option>
            <option value="pptx" ${fmtFilter === 'pptx' ? 'selected' : ''}>PPTX</option>
            <option value="md" ${fmtFilter === 'md' ? 'selected' : ''}>Markdown</option>
            <option value="code" ${fmtFilter === 'code' ? 'selected' : ''}>Code / Config</option>
          </select>
          ${deliverables.length > 0 ? `
            <button type="button" class="hist-clear-all-btn" id="studio-clear-history-btn">
              ${icon('trash2', 'icon', 14)} <span>Clear History</span>
            </button>
          ` : ''}
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div class="studio-empty-editor">
          ${icon('layers', 'icon', 40)}
          <h3>${deliverables.length === 0 ? 'No Exported Deliverables Yet' : 'No Matching Deliverables'}</h3>
          <p>${deliverables.length === 0 ? 'Create and export a validated PDF, DOCX, XLSX, CSV, PPTX, or Code deliverable from the Workbench to see it archived here.' : 'Adjust your search query or format filter.'}</p>
        </div>
      ` : `
        <div class="studio-history-grid">
          ${filtered.map(d => `
            <div class="studio-hist-card">
              <div class="studio-hist-head">
                <span class="studio-fmt-badge fmt-${(d.fileType || 'pdf').toLowerCase()}">${escapeHtml((d.fileType || '').toUpperCase())}</span>
                <span class="studio-status-pill">${escapeHtml(d.exportStatus || 'Validated')}</span>
              </div>
              <div class="studio-hist-filename" title="${escapeHtml(d.fileName)}">${escapeHtml(d.fileName)}</div>
              <div class="studio-hist-meta">
                <span>Source: <strong>${escapeHtml(d.sourceModule || 'Studio')}</strong></span>
                ${d.sourceRecordId ? ` &bull; <code>${escapeHtml(d.sourceRecordId)}</code>` : ''}
              </div>
              <div class="studio-hist-val">${escapeHtml(d.validationSummary || '')}</div>
              <div class="studio-hist-date">
                ${d.createdAt ? new Date(d.createdAt).toLocaleString() : 'Recent'}
                &bull; ${Math.max(1, Math.round(((d.sizeBytes || 0) / 1024) * 10) / 10)} KB
              </div>
              <div class="studio-hist-actions">
                <button type="button" class="studio-hist-dl-btn" data-downloadstudio="${d.id}">
                  ${icon('download', 'icon', 13)} <span>Download</span>
                </button>
                <button type="button" class="studio-hist-open-btn" data-openstudio="${d.id}" title="Reopen in editor to edit or export as another format">
                  ${icon('edit3', 'icon', 13)} <span>Edit / Re-export</span>
                </button>
                <button type="button" class="studio-del-row-btn" data-delstudio="${d.id}" title="Delete record">
                  ${icon('trash2', 'icon', 13)}
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `}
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
