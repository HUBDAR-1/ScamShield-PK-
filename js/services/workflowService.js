/**
 * MAHA AI - Unified Sequential Workflow Orchestrator (MAHA Intelligent Workflow)
 * Stage 1: Security Investigation Lab
 * Stage 2: Mission Mode
 * Stage 3: Creation Studio
 * Supports full execution, stage-by-stage continuation, explicit stage skipping with
 * transparent missing-data disclosures, and persistent linked workflow history.
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */
import { securityService } from './securityInvestigationService.js';
import { missionOrchestrator } from './missionOrchestratorService.js';
import { creationStudioService } from './creationStudioService.js';
import { historyStorageService } from './historyStorageService.js';
import { authService } from './authService.js';

export const workflowService = {
  createWorkflow({ objective, inputText = '', inputType = 'sms', screenshot = null, attachmentText = '' }) {
    const cleanObjective = (objective || inputText || '').trim();
    const id = 'WFL-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000);
    const nowIso = new Date().toISOString();

    const combinedText = [cleanObjective, inputText && inputText !== cleanObjective ? inputText : '', attachmentText]
      .filter(Boolean)
      .join('\n\n')
      .trim();

    const workflow = authService.attachOwnership({
      id,
      objective: cleanObjective || 'Security & Deliverable Workflow',
      submittedText: combinedText,
      inputType: inputType || 'sms',
      hasScreenshot: Boolean(screenshot),
      currentStage: 1, // 1 | 2 | 3 | 4 (Summary)
      overallStatus: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso,
      stages: {
        security: {
          name: 'Security Investigation',
          status: 'Pending', // Pending | Running | Completed | Skipped | Failed
          recordId: null,
          record: null,
          conclusion: null,
          verifiedFindings: [],
          aiAssessments: [],
          error: null,
          unavailableNote: null
        },
        mission: {
          name: 'Mission Mode',
          status: 'Pending',
          recordId: null,
          plan: null,
          conclusion: null,
          operationsPerformed: [],
          checksNotPerformed: [],
          error: null,
          unavailableNote: null
        },
        creation: {
          name: 'Creation Studio',
          status: 'Pending',
          recordId: null,
          deliverable: null,
          format: 'pdf',
          filename: `workflow_report_${id.toLowerCase()}`,
          conclusion: null,
          error: null,
          unavailableNote: null
        }
      },
      summary: null
    });

    historyStorageService.saveWorkflow(workflow);
    return workflow;
  },

  /**
   * Stage 1: Execute Security Investigation Lab
   */
  async runStage1Security(workflow, { screenshot = null, onUpdate = null } = {}) {
    if (!workflow) throw new Error('Workflow record missing.');
    const sec = workflow.stages.security;
    sec.status = 'Running';
    sec.error = null;
    sec.unavailableNote = null;
    workflow.currentStage = 1;
    workflow.overallStatus = 'Running';
    historyStorageService.saveWorkflow(workflow);
    if (onUpdate) onUpdate(workflow);

    try {
      const record = await securityService.analyzeThreat({
        text: workflow.submittedText || workflow.objective,
        type: workflow.inputType || 'sms',
        screenshot
      });
      const rep = record.report || {};
      sec.status = 'Completed';
      sec.recordId = record.id;
      sec.record = record;
      sec.verifiedFindings = (rep.extractedEvidence || []).map(ev => `${ev.type}: ${ev.value} (${ev.status})`);
      sec.aiAssessments = [
        `Verdict: ${rep.verdict || 'EVALUATED'} (${rep.riskScore ?? 0}/100, ${rep.riskClassification || 'Evaluated'})`,
        ...(rep.threatIndicators || [])
      ];
      sec.conclusion = rep.finalConclusion || rep.executiveSummary || 'Security investigation completed.';
      historyStorageService.saveWorkflow(workflow);
      if (onUpdate) onUpdate(workflow);
      return workflow;
    } catch (err) {
      sec.status = 'Failed';
      sec.error = err.message || 'Security Investigation failed.';
      workflow.overallStatus = 'Failed';
      historyStorageService.saveWorkflow(workflow);
      if (onUpdate) onUpdate(workflow);
      throw err;
    }
  },

  skipStage1Security(workflow, onUpdate = null) {
    if (!workflow) return null;
    const sec = workflow.stages.security;
    sec.status = 'Skipped';
    sec.recordId = null;
    sec.record = null;
    sec.conclusion = null;
    sec.unavailableNote = 'Security Investigation was skipped by user. Forensic risk score, indicator extraction, and threat verdict are unavailable.';
    workflow.currentStage = 2;
    workflow.overallStatus = 'Running';
    historyStorageService.saveWorkflow(workflow);
    if (onUpdate) onUpdate(workflow);
    return workflow;
  },

  /**
   * Stage 2: Execute Mission Mode using Stage 1 context (or honest skipped disclosure)
   */
  async runStage2Mission(workflow, { signal = null, onUpdate = null } = {}) {
    if (!workflow) throw new Error('Workflow record missing.');
    const msn = workflow.stages.mission;
    const sec = workflow.stages.security;

    msn.status = 'Running';
    msn.error = null;
    msn.unavailableNote = null;
    workflow.currentStage = 2;
    workflow.overallStatus = 'Running';
    historyStorageService.saveWorkflow(workflow);
    if (onUpdate) onUpdate(workflow);

    try {
      let missionGoal = workflow.submittedText || workflow.objective;
      if (sec.status === 'Completed' && sec.record) {
        const rep = sec.record.report || {};
        missionGoal = `${workflow.objective}\n\n[Stage 1 Security Investigation Findings (${sec.record.id})]:\nVerdict: ${rep.verdict} (${rep.riskScore}/100)\nSummary: ${rep.executiveSummary}\nExtracted Evidence: ${sec.verifiedFindings.join('; ')}`;
      } else if (sec.status === 'Skipped') {
        missionGoal = `${workflow.objective}\n\n[Context Note]: Stage 1 Security Investigation was skipped; evaluate directly from submitted objective.`;
      }

      const plan = missionOrchestrator.generatePlan(missionGoal);
      plan.workflowId = workflow.id;
      msn.recordId = plan.id;
      msn.plan = plan;

      const finalPlan = await missionOrchestrator.executeMission(
        plan,
        {
          onTaskUpdate: (_task, updatedPlan) => {
            msn.plan = updatedPlan;
            historyStorageService.saveWorkflow(workflow);
            if (onUpdate) onUpdate(workflow);
          },
          onPlanUpdate: (updatedPlan) => {
            msn.plan = updatedPlan;
            historyStorageService.saveWorkflow(workflow);
            if (onUpdate) onUpdate(workflow);
          }
        },
        { signal }
      );

      msn.plan = finalPlan;
      msn.status = finalPlan.status === 'Stopped' ? 'Failed' : 'Completed';
      msn.operationsPerformed = finalPlan.operationsPerformed || [];
      msn.checksNotPerformed = finalPlan.checksNotPerformed || [];
      msn.conclusion = `${finalPlan.verdict || 'EVALUATED'} (${finalPlan.riskScore ?? 'N/A'}/100) — ${finalPlan.summary || 'Mission completed.'}`;
      historyStorageService.saveWorkflow(workflow);
      if (onUpdate) onUpdate(workflow);
      return workflow;
    } catch (err) {
      msn.status = 'Failed';
      msn.error = err.message || 'Mission Mode execution failed.';
      historyStorageService.saveWorkflow(workflow);
      if (onUpdate) onUpdate(workflow);
      throw err;
    }
  },

  skipStage2Mission(workflow, onUpdate = null) {
    if (!workflow) return null;
    const msn = workflow.stages.mission;
    msn.status = 'Skipped';
    msn.recordId = null;
    msn.plan = null;
    msn.conclusion = null;
    msn.unavailableNote = 'Mission Mode was skipped by user. Multi-tool execution, live web search correlation, and milestone verification are unavailable.';
    workflow.currentStage = 3;
    workflow.overallStatus = 'Running';
    historyStorageService.saveWorkflow(workflow);
    if (onUpdate) onUpdate(workflow);
    return workflow;
  },

  /**
   * Build combined Creation Studio draft from Stage 1 + Stage 2 (honestly noting any skipped stage)
   */
  buildCombinedStudioDraft(workflow) {
    const sec = workflow.stages.security;
    const msn = workflow.stages.mission;
    const todayStr = new Date().toISOString().slice(0, 10);

    const sections = [
      {
        heading: '1. Workflow Objective & Scope',
        level: 1,
        paragraphs: [workflow.objective || 'MAHA Intelligent Workflow'],
        bullets: [
          `Workflow ID: ${workflow.id}`,
          `Security Investigation (Stage 1): ${sec.status}${sec.recordId ? ' (' + sec.recordId + ')' : ''}`,
          `Mission Mode (Stage 2): ${msn.status}${msn.recordId ? ' (' + msn.recordId + ')' : ''}`
        ]
      }
    ];

    const tables = [];
    const spreadsheetRows = [];
    const slides = [
      {
        title: 'Intelligent Workflow Executive Overview',
        bullets: [
          `Workflow ID: ${workflow.id}`,
          `Objective: ${(workflow.objective || '').slice(0, 130)}`,
          `Stage 1 (Security): ${sec.status}`,
          `Stage 2 (Mission): ${msn.status}`
        ],
        notes: 'Summarize workflow execution across completed and skipped stages.'
      }
    ];

    if (sec.status === 'Completed' && sec.record) {
      const rep = sec.record.report || {};
      sections.push({
        heading: `2. Security Investigation Findings (${sec.record.id})`,
        level: 1,
        paragraphs: [rep.executiveSummary || sec.conclusion || ''],
        bullets: [
          `Verified Findings: ${sec.verifiedFindings.join(' | ') || 'None extracted'}`,
          `AI Assessment: ${sec.aiAssessments.join(' | ')}`
        ],
        callout: rep.finalConclusion || ''
      });
      if (rep.extractedEvidence && rep.extractedEvidence.length) {
        tables.push({
          title: 'Security Lab Extracted Evidence',
          columns: ['Evidence Type', 'Value', 'Verification Status'],
          rows: rep.extractedEvidence.map(ev => [ev.type, ev.value, ev.status])
        });
        rep.extractedEvidence.forEach(ev => spreadsheetRows.push(['Security Lab', ev.type, ev.value, ev.status]));
      }
      slides.push({
        title: `Security Investigation (${sec.record.id})`,
        bullets: [sec.conclusion || '', ...sec.verifiedFindings.slice(0, 4)],
        notes: rep.executiveSummary || 'Security investigation conclusion.'
      });
    } else {
      sections.push({
        heading: '2. Security Investigation (Unavailable)',
        level: 1,
        paragraphs: [sec.unavailableNote || 'Stage 1 was not completed; no security investigation data available.'],
        bullets: []
      });
    }

    if (msn.status === 'Completed' && msn.plan) {
      const plan = msn.plan;
      sections.push({
        heading: `3. Mission Mode Execution & Tool Results (${plan.id})`,
        level: 1,
        paragraphs: [plan.summary || msn.conclusion || ''],
        bullets: [
          ...(plan.operationsPerformed || []).map(op => `[EXECUTED] ${op}`),
          ...(plan.checksNotPerformed || []).map(chk => `[UNCONFIGURED] ${chk}`)
        ]
      });
      tables.push({
        title: 'Mission Mode Milestone & Tool Log',
        columns: ['Task', 'Tool', 'Status', 'Verification'],
        rows: (plan.tasks || []).map(t => [t.title, t.tool, t.status, t.verificationNote || ''])
      });
      (plan.evidence || []).forEach(ev => spreadsheetRows.push(['Mission Mode', ev.type, ev.value, ev.verified ? 'Verified' : 'Observed']));
      slides.push({
        title: `Mission Mode Outcomes (${plan.id})`,
        bullets: [msn.conclusion || '', ...(plan.evidence || []).slice(0, 4).map(e => `${e.type}: ${e.value}`)],
        notes: plan.limitations || 'Mission execution results.'
      });
    } else {
      sections.push({
        heading: '3. Mission Mode (Unavailable)',
        level: 1,
        paragraphs: [msn.unavailableNote || 'Stage 2 was not completed; no mission execution data available.'],
        bullets: []
      });
    }

    const references = [];
    if (msn.plan && msn.plan.evidence) {
      msn.plan.evidence.filter(e => e.type === 'Web Source').forEach(e => references.push(e.value));
    }
    if (sec.status === 'Completed') {
      references.push('PTA Anti-Spam Shortcode: 9000', 'FIA NR3C Cyber Crime Helpline: 1991');
    }

    const limitations = [
      sec.unavailableNote,
      msn.unavailableNote,
      msn.plan?.limitations,
      sec.record?.report?.limitations
    ].filter(Boolean).join(' ');

    if (limitations) {
      sections.push({
        heading: '4. Workflow Limitations & Disclosures',
        level: 1,
        paragraphs: [limitations],
        bullets: []
      });
    }

    return {
      title: `MAHA Intelligent Workflow Report — ${workflow.id}`,
      subtitle: (workflow.objective || '').slice(0, 90),
      documentType: 'Workflow Intelligence Dossier',
      date: todayStr,
      sourceModule: 'Intelligent Workflow',
      sourceRecordId: workflow.id,
      executiveSummary: [sec.conclusion, msn.conclusion].filter(Boolean).join(' ') || `Workflow ${workflow.id} summary compiled from available stages.`,
      metadata: [
        { key: 'Workflow ID', value: workflow.id },
        { key: 'Stage 1 (Security)', value: sec.status + (sec.recordId ? ` (${sec.recordId})` : '') },
        { key: 'Stage 2 (Mission)', value: msn.status + (msn.recordId ? ` (${msn.recordId})` : '') }
      ],
      sections,
      tables,
      spreadsheet: {
        sheetName: 'Workflow Findings',
        columns: ['Stage', 'Category', 'Value', 'Status'],
        rows: spreadsheetRows.length ? spreadsheetRows : [['Workflow', 'Status', workflow.overallStatus, 'Recorded']]
      },
      slides,
      references
    };
  },

  /**
   * Stage 3: Generate & Validate Creation Studio Deliverable
   */
  async runStage3Creation(workflow, { format = 'pdf', filename = null, onUpdate = null } = {}) {
    if (!workflow) throw new Error('Workflow record missing.');
    const cr = workflow.stages.creation;
    cr.status = 'Running';
    cr.error = null;
    cr.unavailableNote = null;
    cr.format = format;
    workflow.currentStage = 3;
    workflow.overallStatus = 'Running';
    historyStorageService.saveWorkflow(workflow);
    if (onUpdate) onUpdate(workflow);

    try {
      const draft = this.buildCombinedStudioDraft(workflow);
      const cat = format === 'pptx' ? 'presentation' : (['xlsx', 'csv'].includes(format) ? 'spreadsheet' : 'document');
      const res = await creationStudioService.exportAndSaveDeliverable({
        draft,
        format,
        filename: filename || cr.filename || `workflow_${workflow.id}`,
        category: cat,
        templateId: 'report'
      });

      cr.status = 'Completed';
      cr.recordId = res.record.id;
      cr.deliverable = res.record;
      cr.filename = res.record.fileName;
      cr.conclusion = `Validated & exported ${res.record.fileName} (${res.record.validationSummary})`;

      // Also link deliverable to Stage 1 & Stage 2 records if completed
      if (workflow.stages.security.recordId) {
        historyStorageService.linkDeliverableToSource('Security Lab', workflow.stages.security.recordId, {
          id: res.record.id,
          fileName: res.record.fileName,
          fileType: res.record.fileType,
          createdAt: res.record.createdAt
        });
      }
      if (workflow.stages.mission.recordId) {
        historyStorageService.linkDeliverableToSource('Mission Mode', workflow.stages.mission.recordId, {
          id: res.record.id,
          fileName: res.record.fileName,
          fileType: res.record.fileType,
          createdAt: res.record.createdAt
        });
      }

      return this.finalizeWorkflowSummary(workflow, onUpdate);
    } catch (err) {
      cr.status = 'Failed';
      cr.error = err.message || 'Creation Studio export failed.';
      historyStorageService.saveWorkflow(workflow);
      if (onUpdate) onUpdate(workflow);
      throw err;
    }
  },

  skipStage3Creation(workflow, onUpdate = null) {
    if (!workflow) return null;
    const cr = workflow.stages.creation;
    cr.status = 'Skipped';
    cr.recordId = null;
    cr.deliverable = null;
    cr.conclusion = null;
    cr.unavailableNote = 'Creation Studio was skipped by user. No downloadable file deliverable was generated.';
    return this.finalizeWorkflowSummary(workflow, onUpdate);
  },

  finalizeWorkflowSummary(workflow, onUpdate = null) {
    const s1 = workflow.stages.security;
    const s2 = workflow.stages.mission;
    const s3 = workflow.stages.creation;

    const skippedStages = [s1, s2, s3].filter(s => s.status === 'Skipped').map(s => s.name);
    const failedStages = [s1, s2, s3].filter(s => s.status === 'Failed').map(s => s.name);
    const completedStages = [s1, s2, s3].filter(s => s.status === 'Completed').map(s => s.name);

    let overallStatus = 'Completed';
    if (failedStages.length > 0 && completedStages.length === 0) {
      overallStatus = 'Failed';
    } else if (skippedStages.length > 0 || failedStages.length > 0) {
      overallStatus = 'Completed (Partial)';
    }

    const limitations = [
      s1.unavailableNote,
      s2.unavailableNote,
      s3.unavailableNote,
      s1.error,
      s2.error,
      s3.error
    ].filter(Boolean);

    workflow.currentStage = 4;
    workflow.overallStatus = overallStatus;
    workflow.summary = {
      objective: workflow.objective,
      investigationConclusion: s1.conclusion || s1.unavailableNote || 'Not executed',
      missionConclusion: s2.conclusion || s2.unavailableNote || 'Not executed',
      creationResult: s3.conclusion || s3.unavailableNote || 'No deliverable generated',
      skippedStages,
      failedStages,
      limitations,
      overallStatus
    };

    historyStorageService.saveWorkflow(workflow);
    if (onUpdate) onUpdate(workflow);
    return workflow;
  }
};
