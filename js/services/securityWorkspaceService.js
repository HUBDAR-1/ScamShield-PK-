/**
 * Scam Shield PK - Automated 7-Stage Security Investigation Pipeline Orchestrator
 * One Start Action -> Automatic 7-Stage Execution -> Complete Graphical Report
 * Reuses securityInvestigationService, workspaceService, creationStudioService, and historyStorageService.
 */
import { authService } from './authService.js';
import { historyStorageService } from './historyStorageService.js';
import { securityService } from './securityInvestigationService.js';
import { workspaceService } from './workspaceService.js';
import { creationStudioService } from './creationStudioService.js';

export const SECURITY_WORKSPACE_STEPS = [
  { num: 1, key: 'input', label: 'Input & Evidence' },
  { num: 2, key: 'investigation', label: 'Security Investigation' },
  { num: 3, key: 'research', label: 'Deep Research' },
  { num: 4, key: 'monitoring', label: 'Monitoring & Analytics' },
  { num: 5, key: 'creation', label: 'Creation Studio' },
  { num: 6, key: 'report', label: 'Graphical Report' },
  { num: 7, key: 'export', label: 'Export' }
];

function withTimeout(promise, ms, label) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export const securityWorkspaceService = {
  _activeRunIds: new Set(),

  createWorkspace({ url = '', message = '', type = 'sms', evidenceList = [] } = {}) {
    const id = 'SW-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000);
    const nowIso = new Date().toISOString();
    const base = {
      id,
      createdAt: nowIso,
      updatedAt: nowIso,
      currentStep: 1,
      overallStatus: 'Draft',
      isRunning: false,
      timing: { startedAt: null, completedAt: null, elapsedMs: 0 },
      timelineEvents: [],
      input: {
        url: (url || '').trim(),
        message: (message || '').trim(),
        type: type || 'sms',
        evidenceList: Array.isArray(evidenceList) ? evidenceList : [],
        evidenceTypes: [],
        extractedDocumentText: ''
      },
      steps: {
        input: { status: 'Pending', statusNote: 'Waiting for evidence', updatedAt: null },
        investigation: { status: 'Pending', statusNote: 'Pending', recordId: null, record: null, error: null },
        research: { status: 'Pending', statusNote: 'Pending', recordId: null, record: null, query: '', error: null, limitation: null },
        monitoring: { status: 'Pending', statusNote: 'Pending', analytics: null },
        creation: { status: 'Pending', statusNote: 'Pending', format: 'pdf', draft: null, usedFallbackDraft: false, error: null },
        report: { status: 'Pending', statusNote: 'Pending', generatedAt: null },
        export: { status: 'Pending', statusNote: 'Pending', exported: false, lastExport: null, error: null }
      }
    };
    return authService.attachOwnership(base);
  },

  loadOrCreateActiveWorkspace() {
    const activeId = historyStorageService.getActiveSecurityWorkspaceId();
    if (activeId) {
      const existing = historyStorageService.getSecurityWorkspaceById(activeId);
      if (existing) {
        existing.isRunning = false; // Clear stale running flag after page reload
        return existing;
      }
    }
    return this.createWorkspace();
  },

  persistProgress(ws) {
    if (!ws) return null;
    ws.updatedAt = new Date().toISOString();
    return historyStorageService.saveSecurityWorkspace(ws);
  },

  getProgressPercent(ws) {
    if (!ws || !ws.steps) return 0;
    const keys = ['input', 'investigation', 'research', 'monitoring', 'creation', 'report', 'export'];
    let done = 0;
    for (const k of keys) {
      const st = ws.steps[k]?.status || 'Pending';
      if (st === 'Completed' || st === 'Failed' || st === 'Skipped' || st === 'Ready') {
        done += 1;
      } else if (st === 'Running') {
        done += 0.5;
      }
    }
    return Math.min(100, Math.round((done / keys.length) * 100));
  },

  async addEvidenceFile(ws, fileMetaWithB64) {
    if (!ws || !fileMetaWithB64) return ws;
    const evId = 'EV-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(100 + Math.random() * 900);
    const entry = { ...fileMetaWithB64, id: evId, hasBlob: Boolean(fileMetaWithB64.base64) };
    ws.input.evidenceList = [...(ws.input.evidenceList || []), entry];
    if (fileMetaWithB64.base64) {
      try {
        await historyStorageService.storeFileBlob(`${ws.id}_${evId}`, fileMetaWithB64.base64, {
          name: fileMetaWithB64.name,
          type: fileMetaWithB64.type,
          size: fileMetaWithB64.size
        });
      } catch (e) {
        console.warn('[SecurityWorkspace] IndexedDB blob save fallback:', e);
      }
    }
    this.persistProgress(ws);
    return ws;
  },

  removeEvidenceFile(ws, evId) {
    if (!ws) return ws;
    ws.input.evidenceList = (ws.input.evidenceList || []).filter(e => e.id !== evId);
    this.persistProgress(ws);
    return ws;
  },

  _recordEvent(ws, stageNum, stageName, status, detail) {
    if (!ws.timelineEvents) ws.timelineEvents = [];
    ws.timelineEvents.push({
      stageNum,
      stageName,
      status,
      detail,
      timestamp: new Date().toISOString()
    });
  },

  /**
   * ONE-CLICK AUTOMATED 7-STAGE PIPELINE
   * Executes Stages 1 -> 7 sequentially with real dependencies, error isolation, and progress persistence.
   */
  async runAutomatedPipeline(ws, { onUpdate = null, forceRerun = false } = {}) {
    if (!ws) throw new Error('Workspace not initialized.');
    if (this._activeRunIds.has(ws.id) || ws.isRunning) {
      throw new Error('An investigation is already running for this workspace.');
    }

    const hasUrl = Boolean((ws.input.url || '').trim());
    const hasMsg = Boolean((ws.input.message || '').trim());
    const hasFiles = (ws.input.evidenceList || []).length > 0;
    if (!hasUrl && !hasMsg && !hasFiles) {
      throw new Error('Please provide a URL, suspicious message/email, or upload at least one evidence file before starting.');
    }

    if (!forceRerun && ws.steps.report?.status === 'Completed' && ws.overallStatus?.startsWith('Completed')) {
      return ws; // Prevent duplicate report generation for an already completed investigation
    }

    this._activeRunIds.add(ws.id);
    ws.isRunning = true;
    ws.overallStatus = 'Running';
    ws.timing = { startedAt: new Date().toISOString(), completedAt: null, elapsedMs: 0 };
    ws.timelineEvents = [];

    const notify = () => {
      if (ws.timing?.startedAt) {
        ws.timing.elapsedMs = Date.now() - new Date(ws.timing.startedAt).getTime();
      }
      this.persistProgress(ws);
      if (onUpdate) onUpdate(ws);
    };

    try {
      // =======================================================================
      // STAGE 1: Input & Evidence Processing
      // =======================================================================
      ws.currentStep = 1;
      ws.steps.input = { status: 'Running', statusNote: 'Validating evidence and extracting document text...', updatedAt: null };
      notify();

      const detectedTypes = [];
      if (hasUrl) detectedTypes.push('URL');
      if (hasMsg) detectedTypes.push(ws.input.type === 'email' ? 'Email' : 'Message');

      let extractedDocChunks = [];
      let primaryImage = null;

      for (const ev of (ws.input.evidenceList || [])) {
        const lower = (ev.name || '').toLowerCase();
        const ftype = (ev.type || '').toLowerCase();
        const isDoc = Boolean(ev.isDocument) || lower.endsWith('.pdf') || lower.endsWith('.docx') || lower.endsWith('.txt') ||
          ftype === 'application/pdf' || ftype.includes('wordprocessingml') || ftype === 'text/plain';

        if (isDoc) {
          detectedTypes.push(lower.endsWith('.pdf') ? 'PDF' : (lower.endsWith('.docx') ? 'DOCX' : 'TXT'));
          if (ev.base64) {
            try {
              const docResp = await withTimeout(fetch('/api/tools/analyze-doc', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fileName: ev.name, mimeType: ev.type, fileBase64: ev.base64 })
              }), 20000, 'Document text extraction');
              const docData = await docResp.json().catch(() => ({}));
              if (docResp.ok && docData.success && docData.extractedText) {
                extractedDocChunks.push(`[${ev.name}]\n${docData.extractedText}`);
              } else if (docData.error) {
                extractedDocChunks.push(`[${ev.name} Notice]: ${docData.error}`);
              }
            } catch (docErr) {
              extractedDocChunks.push(`[${ev.name} Notice]: ${docErr.message}`);
            }
          }
        } else {
          detectedTypes.push('Screenshot');
          if (!primaryImage && ev.base64) {
            primaryImage = ev;
          }
        }
      }

      ws.input.evidenceTypes = [...new Set(detectedTypes)];
      ws.input.extractedDocumentText = extractedDocChunks.join('\n\n');
      ws.steps.input = {
        status: 'Completed',
        statusNote: `Processed ${ws.input.evidenceTypes.join(', ') || 'Text'} evidence`,
        updatedAt: new Date().toISOString()
      };
      this._recordEvent(ws, 1, 'Input & Evidence', 'Completed', ws.steps.input.statusNote);
      notify();

      // =======================================================================
      // STAGE 2: Security Investigation
      // =======================================================================
      ws.currentStep = 2;
      ws.steps.investigation = { status: 'Running', statusNote: 'Analyzing URLs, indicators, and threat vectors...', recordId: null, record: null, error: null };
      notify();

      const combinedAnalysisText = [
        ws.input.url ? `Submitted URL: ${ws.input.url}` : '',
        ws.input.message || '',
        ws.input.extractedDocumentText ? `Extracted Document Text:\n${ws.input.extractedDocumentText}` : ''
      ].filter(Boolean).join('\n\n');

      try {
        const invRecord = await withTimeout(securityService.analyzeThreat({
          text: combinedAnalysisText,
          type: ws.input.type || 'sms',
          screenshot: primaryImage
        }), 35000, 'Security Investigation');

        ws.steps.investigation = {
          status: 'Completed',
          statusNote: `Verdict: ${invRecord.report?.verdict || 'N/A'} (${invRecord.report?.riskScore ?? 0}/100)`,
          recordId: invRecord.id,
          record: invRecord,
          error: null
        };
        this._recordEvent(ws, 2, 'Security Investigation', 'Completed', ws.steps.investigation.statusNote);
      } catch (invErr) {
        ws.steps.investigation = {
          status: 'Failed',
          statusNote: `Investigation error: ${invErr.message}`,
          recordId: null,
          record: null,
          error: invErr.message || 'Security analysis failed.'
        };
        this._recordEvent(ws, 2, 'Security Investigation', 'Failed', ws.steps.investigation.statusNote);
      }
      notify();

      // =======================================================================
      // STAGE 3: Deep Research (Automatic when relevant, safe continuation)
      // =======================================================================
      ws.currentStep = 3;
      const invReport = ws.steps.investigation.record?.report;
      const researchQuery = (
        ws.input.url ||
        (invReport?.suspiciousUrls && invReport.suspiciousUrls[0]) ||
        (ws.input.message || '').trim().slice(0, 110)
      ).trim();

      if (!researchQuery) {
        ws.steps.research = {
          status: 'Skipped',
          statusNote: 'No searchable URL or text query available for Deep Research.',
          recordId: null,
          record: null,
          query: '',
          error: null,
          limitation: 'No searchable text/URL provided.'
        };
        this._recordEvent(ws, 3, 'Deep Research', 'Skipped', ws.steps.research.statusNote);
      } else {
        ws.steps.research = {
          status: 'Running',
          statusNote: `Searching external sources for "${researchQuery.slice(0, 48)}"...`,
          recordId: null,
          record: null,
          query: researchQuery,
          error: null,
          limitation: null
        };
        notify();

        try {
          const resRecord = await withTimeout(workspaceService.runDeepResearch({
            query: researchQuery,
            focusNote: invReport ? `Verdict: ${invReport.verdict}, Score: ${invReport.riskScore}/100` : ''
          }), 25000, 'Deep Research');

          const srcCount = (resRecord.sources || []).length;
          ws.steps.research = {
            status: 'Completed',
            statusNote: srcCount > 0 ? `Retrieved ${srcCount} external source(s)` : 'Completed (0 matching external sources)',
            recordId: resRecord.id,
            record: resRecord,
            query: researchQuery,
            error: null,
            limitation: srcCount === 0 ? 'Live search returned 0 matching public web sources.' : null
          };
          this._recordEvent(ws, 3, 'Deep Research', 'Completed', ws.steps.research.statusNote);
        } catch (resErr) {
          ws.steps.research = {
            status: 'Failed',
            statusNote: `External research unavailable: ${resErr.message}`,
            recordId: null,
            record: null,
            query: researchQuery,
            error: resErr.message || 'External research failed.',
            limitation: `External research could not be completed (${resErr.message}).`
          };
          this._recordEvent(ws, 3, 'Deep Research', 'Failed', ws.steps.research.statusNote);
        }
      }
      notify();

      // =======================================================================
      // STAGE 4: Monitoring & Visual Analytics (Built strictly from real data)
      // =======================================================================
      ws.currentStep = 4;
      ws.steps.monitoring = { status: 'Running', statusNote: 'Constructing evidence & indicator analytics...', analytics: null };
      notify();

      const analytics = this._buildVisualAnalytics(ws);
      ws.steps.monitoring = {
        status: 'Completed',
        statusNote: `Mapped ${analytics.nodes.length} relationship nodes and ${analytics.severityBars.length} metric groups`,
        analytics
      };
      this._recordEvent(ws, 4, 'Monitoring & Visual Analytics', 'Completed', ws.steps.monitoring.statusNote);
      notify();

      // =======================================================================
      // STAGE 5: Creation Studio (Automatic report content preparation)
      // =======================================================================
      ws.currentStep = 5;
      ws.steps.creation = { status: 'Running', statusNote: 'Preparing structured report content...', format: 'pdf', draft: null, usedFallbackDraft: false, error: null };
      notify();

      try {
        const contextText = this.buildCombinedContextText(ws);
        const genRes = await withTimeout(creationStudioService.generateDraft({
          instruction: 'Synthesize a concise, evidence-backed cybersecurity intelligence report from these findings. Do not invent facts.',
          sourceText: contextText,
          sourceModule: 'Security Workspace',
          sourceRecordId: ws.id,
          category: 'document',
          templateId: 'report',
          format: 'pdf',
          runDeepResearch: false
        }), 25000, 'Creation Studio');

        const isLocalFallback = Boolean(genRes.usedFallback);
        ws.steps.creation = {
          status: 'Completed',
          statusNote: isLocalFallback
            ? 'Prepared locally from verified findings (Gemini AI synthesis unavailable)'
            : 'Structured report content prepared via Creation Studio',
          format: 'pdf',
          draft: genRes.draft,
          usedFallbackDraft: isLocalFallback,
          error: isLocalFallback ? 'Gemini AI synthesis timed out or was unavailable; local fallback used.' : null
        };
      } catch (crErr) {
        const fallbackDraft = this.buildFallbackDraft(ws);
        ws.steps.creation = {
          status: 'Completed',
          statusNote: `Prepared structured report from local findings (AI Studio fallback: ${crErr.message})`,
          format: 'pdf',
          draft: fallbackDraft,
          usedFallbackDraft: true,
          error: crErr.message
        };
      }
      this._recordEvent(ws, 5, 'Creation Studio', 'Completed', ws.steps.creation.statusNote);
      notify();

      // =======================================================================
      // STAGE 6: Graphical Report Generation & Persistent Save
      // =======================================================================
      ws.currentStep = 6;
      ws.steps.report = {
        status: 'Completed',
        statusNote: 'Graphical intelligence report generated and saved to history',
        generatedAt: new Date().toISOString()
      };
      this._recordEvent(ws, 6, 'Graphical Report', 'Completed', ws.steps.report.statusNote);

      // =======================================================================
      // STAGE 7: Export Readiness (Optional download — never auto-downloads)
      // =======================================================================
      ws.steps.export = {
        status: 'Ready',
        statusNote: 'Ready for optional PDF, DOCX, or PPTX export',
        exported: false,
        lastExport: null,
        error: null
      };
      this._recordEvent(ws, 7, 'Export', 'Ready', 'PDF, DOCX, and PPTX exporters ready');

      const hasStageFailure = ws.steps.investigation.status === 'Failed' || ws.steps.research.status === 'Failed';
      ws.overallStatus = hasStageFailure ? 'Completed (With Limitations)' : 'Completed';
      ws.timing.completedAt = new Date().toISOString();
      ws.timing.elapsedMs = Date.now() - new Date(ws.timing.startedAt).getTime();
      ws.isRunning = false;
      notify();
      return ws;
    } finally {
      ws.isRunning = false;
      this._activeRunIds.delete(ws.id);
      this.persistProgress(ws);
      if (onUpdate) onUpdate(ws);
    }
  },

  _buildVisualAnalytics(ws) {
    const inv = ws.steps.investigation.record;
    const rep = inv?.report || {};
    const res = ws.steps.research.record;
    const evidenceList = ws.input.evidenceList || [];
    const urls = rep.suspiciousUrls || (ws.input.url ? [ws.input.url] : []);
    const indicators = rep.threatIndicators || [];
    const socialEng = rep.socialEngineering || [];
    const urgency = rep.urgencyIndicators || [];
    const sources = res?.sources || [];

    const nodes = [
      { id: 'hub', label: ws.id, role: 'Investigation Hub', status: rep.verdict || 'PENDING' },
      { id: 'input', label: (ws.input.evidenceTypes || ['Input']).join('/'), role: 'Evidence Intake', status: ws.steps.input.status },
      { id: 'inv', label: rep.verdict || ws.steps.investigation.status, role: 'Security Engine', status: ws.steps.investigation.status },
      { id: 'res', label: `${sources.length} Sources`, role: 'Deep Research', status: ws.steps.research.status }
    ];
    if (urls.length) nodes.push({ id: 'urls', label: `${urls.length} URL(s)`, role: 'Domain Indicator', status: 'Flagged' });
    if (evidenceList.length) nodes.push({ id: 'files', label: `${evidenceList.length} File(s)`, role: 'Artifacts', status: 'Attached' });

    const severityBars = [
      { label: 'Threat Indicators', value: indicators.length, color: '#EF4444' },
      { label: 'Suspicious URLs', value: urls.length, color: '#F97316' },
      { label: 'Social Engineering', value: socialEng.length, color: '#0284C7' },
      { label: 'Urgency Cues', value: urgency.length, color: '#F59E0B' },
      { label: 'Research Sources', value: sources.length, color: '#7C3AED' }
    ];

    return {
      riskScore: typeof rep.riskScore === 'number' ? rep.riskScore : null,
      verdict: rep.verdict || 'INCONCLUSIVE',
      nodes,
      severityBars
    };
  },

  buildCombinedContextText(ws) {
    const parts = [];
    parts.push(`WORKSPACE ID: ${ws.id}`);
    if (ws.input.url) parts.push(`SUBMITTED URL: ${ws.input.url}`);
    if (ws.input.message) parts.push(`SUBMITTED TEXT:\n${ws.input.message}`);
    if (ws.input.extractedDocumentText) parts.push(`EXTRACTED DOCUMENTS:\n${ws.input.extractedDocumentText.slice(0, 4000)}`);

    const inv = ws.steps.investigation.record;
    if (inv && inv.report) {
      const r = inv.report;
      parts.push(`--- SECURITY INVESTIGATION (${inv.id}) ---`);
      parts.push(`Verdict: ${r.verdict} | Risk Score: ${r.riskScore}/100 (${r.riskClassification})`);
      if (r.executiveSummary) parts.push(`Summary: ${r.executiveSummary}`);
      if (r.threatIndicators?.length) parts.push(`Indicators:\n- ${r.threatIndicators.join('\n- ')}`);
      if (r.limitations) parts.push(`Limitations: ${r.limitations}`);
    } else if (ws.steps.investigation.error) {
      parts.push(`--- SECURITY INVESTIGATION FAILED ---\n${ws.steps.investigation.error}`);
    }

    const res = ws.steps.research.record;
    if (ws.steps.research.status === 'Completed' && res) {
      parts.push(`--- DEEP RESEARCH (${res.id}) ---`);
      parts.push(`Query: ${res.query}`);
      if (res.sources?.length) {
        parts.push('Retrieved Sources:\n' + res.sources.map((s, i) => `${i + 1}. ${s.title} (${s.url})`).join('\n'));
      }
    } else if (ws.steps.research.limitation) {
      parts.push(`--- DEEP RESEARCH LIMITATION ---\n${ws.steps.research.limitation}`);
    }
    return parts.join('\n\n');
  },

  buildFallbackDraft(ws) {
    const inv = ws.steps.investigation.record;
    const r = inv?.report || {};
    const res = ws.steps.research.record;
    return {
      title: `Security Intelligence Report (${ws.id})`,
      subtitle: `Verdict: ${r.verdict || 'INCONCLUSIVE'} | Risk Score: ${r.riskScore ?? 'N/A'}/100`,
      documentType: 'Cybersecurity Intelligence Report',
      sourceModule: 'Security Workspace',
      sourceRecordId: ws.id,
      executiveSummary: r.executiveSummary || 'Automated investigation completed from submitted workspace evidence.',
      sections: [
        {
          heading: 'Submitted Evidence & Scope',
          level: 1,
          paragraphs: [
            ws.input.url ? `Target URL: ${ws.input.url}` : 'Target URL: None provided',
            ws.input.message ? `Message Excerpt: ${ws.input.message.slice(0, 500)}` : 'Message: None provided'
          ],
          bullets: (ws.input.evidenceList || []).map(e => `${e.name} (${Math.max(1, Math.round((e.size || 0) / 1024))} KB)`)
        },
        {
          heading: 'Security Investigation Findings',
          level: 1,
          paragraphs: [r.finalConclusion || ws.steps.investigation.error || 'No conclusion generated.'],
          bullets: r.threatIndicators || [],
          callout: r.limitations || ws.steps.research.limitation || ''
        },
        {
          heading: 'Recommended Actions',
          level: 1,
          bullets: r.recommendedActions || [
            'Do not click unverified links or disclose OTPs, PINs, or passwords.',
            'Report suspicious Pakistani SMS/calls to PTA 9000 or FIA Cyber Crime.'
          ]
        }
      ],
      references: (res?.sources || []).map(s => `${s.title} - ${s.url}`)
    };
  },

  async runExport(ws, { format = 'pdf', filename = '' } = {}, onUpdate = null) {
    if (!ws) throw new Error('Workspace not initialized.');
    const s7 = ws.steps.export;
    const baseDraft = ws.steps.creation.draft || this.buildFallbackDraft(ws);
    const inv = ws.steps.investigation.record;
    const rep = inv?.report || {};
    const res = ws.steps.research.record;
    const draft = {
      ...baseDraft,
      analytics: {
        riskScore: typeof rep.riskScore === 'number' ? rep.riskScore : null,
        verdict: rep.verdict || 'INCONCLUSIVE',
        timeline: (ws.timelineEvents || []).slice(0, 6),
        nodes: ws.steps.monitoring?.analytics?.nodes || [],
        bars: ws.steps.monitoring?.analytics?.severityBars || [
          { label: 'Evidence Artifacts', value: (ws.input?.evidenceList || []).length },
          { label: 'Threat Indicators', value: (rep.threatIndicators || []).length },
          { label: 'Suspicious URLs', value: (rep.suspiciousUrls || []).length },
          { label: 'Research Sources', value: (res?.sources || []).length }
        ]
      }
    };

    s7.status = 'Running';
    s7.error = null;
    this.persistProgress(ws);
    if (onUpdate) onUpdate(ws);

    try {
      const exported = await creationStudioService.exportAndSaveDeliverable({
        draft,
        format,
        filename: filename || `scamshield_${ws.id.toLowerCase()}`,
        category: format === 'pptx' ? 'presentation' : 'document',
        templateId: format === 'pptx' ? 'exec_deck' : 'report'
      });
      s7.status = 'Completed';
      s7.exported = true;
      s7.statusNote = `Exported ${exported.filename}`;
      s7.lastExport = {
        format,
        filename: exported.filename,
        recordId: exported.record?.id || null,
        exportedAt: new Date().toISOString()
      };
      this.persistProgress(ws);
      if (onUpdate) onUpdate(ws);
      return exported;
    } catch (err) {
      s7.status = 'Failed';
      s7.error = err.message || 'Export failed.';
      this.persistProgress(ws);
      if (onUpdate) onUpdate(ws);
      throw err;
    }
  }
};
