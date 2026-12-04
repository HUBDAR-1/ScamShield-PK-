/**
 * MAHA AI - Creation Studio Orchestration, Source Conversion & Validated Export Service
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 * Connects General Assistant, Mission Mode, Deep Research, Document Intelligence, and Security Lab
 * to genuine, validated PDF, DOCX, XLSX, CSV, PPTX, Markdown, and Code deliverables.
 */
import { historyStorageService } from './historyStorageService.js';

export const STUDIO_CATEGORIES = [
  {
    id: 'document',
    label: 'Documents',
    description: 'Reports, proposals, technical docs, study notes & formal letters',
    formats: ['pdf', 'docx', 'md'],
    templates: [
      { id: 'report', label: 'Professional Report' },
      { id: 'research_report', label: 'Research Report' },
      { id: 'business_proposal', label: 'Business Proposal' },
      { id: 'project_doc', label: 'Project Documentation' },
      { id: 'meeting_summary', label: 'Meeting Summary' },
      { id: 'study_notes', label: 'Study Notes' },
      { id: 'formal_letter', label: 'Formal Letter' }
    ]
  },
  {
    id: 'spreadsheet',
    label: 'Spreadsheets',
    description: 'Multi-sheet Excel workbooks with formulas & clean CSV datasets',
    formats: ['xlsx', 'csv'],
    templates: [
      { id: 'data_table', label: 'Structured Data Table' },
      { id: 'data_summary', label: 'Data Summary & Metrics' }
    ]
  },
  {
    id: 'presentation',
    label: 'Presentations',
    description: 'Widescreen PPTX decks with structured slides & speaker notes',
    formats: ['pptx'],
    templates: [
      { id: 'slide_deck', label: 'Executive Presentation' },
      { id: 'research_deck', label: 'Research Briefing Deck' }
    ]
  },
  {
    id: 'code',
    label: 'Code & Technical',
    description: 'Validated code files, README docs, architecture specs & safe configs',
    formats: ['code', 'md'],
    templates: [
      { id: 'source_code', label: 'Code File' },
      { id: 'readme_doc', label: 'README Documentation' },
      { id: 'tech_spec', label: 'Technical Documentation' },
      { id: 'config_template', label: 'Config Template (No Secrets)' }
    ]
  }
];

export const CODE_EXTENSIONS = [
  { ext: '.py', label: 'Python (.py)' },
  { ext: '.js', label: 'JavaScript (.js)' },
  { ext: '.ts', label: 'TypeScript (.ts)' },
  { ext: '.html', label: 'HTML (.html)' },
  { ext: '.css', label: 'CSS (.css)' },
  { ext: '.json', label: 'JSON (.json)' },
  { ext: '.sql', label: 'SQL (.sql)' },
  { ext: '.sh', label: 'Shell (.sh)' },
  { ext: '.yaml', label: 'YAML (.yaml)' },
  { ext: '.env.example', label: 'Env Template (.env.example)' },
  { ext: '.md', label: 'Markdown (.md)' }
];

export function sanitizeClientFilename(rawName, format, codeExt = '.py') {
  const fmt = (format || 'pdf').toLowerCase().trim();
  let base = String(rawName || 'maha_deliverable')
    .replace(/[/\\]+/g, '_')
    .replace(/[^a-zA-Z0-9._\- ]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/^[._-]+|[._-]+$/g, '') || 'maha_deliverable';

  if (fmt === 'code') {
    const allowed = CODE_EXTENSIONS.map(c => c.ext);
    const matched = allowed.find(ext => base.toLowerCase().endsWith(ext));
    if (matched) return base.slice(0, 72);
    return base.slice(0, 56) + (allowed.includes(codeExt) ? codeExt : '.txt');
  }

  base = base.replace(/\.(pdf|docx|xlsx|csv|pptx|md|txt)$/i, '');
  base = base.slice(0, 56).replace(/^[._-]+|[._-]+$/g, '') || 'maha_deliverable';
  return `${base}.${fmt}`;
}

function triggerBrowserDownload(base64Str, mimeType, filename) {
  if (typeof document === 'undefined' || typeof atob === 'undefined') {
    return false;
  }
  const binaryStr = atob(base64Str);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 400);
  return true;
}

function parseMarkdownSectionsAndTables(mdText) {
  const lines = String(mdText || '').split(/\r?\n/);
  const sections = [];
  const tables = [];
  let currentSec = { heading: 'Overview', level: 1, paragraphs: [], bullets: [] };
  let codeBlock = null;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      if (!codeBlock) {
        codeBlock = { lang: trimmed.slice(3).trim() || 'text', lines: [] };
      } else {
        currentSec.paragraphs.push(codeBlock.lines.join('\n'));
        codeBlock = null;
      }
      i++;
      continue;
    }
    if (codeBlock) {
      codeBlock.lines.push(line);
      i++;
      continue;
    }

    // Markdown table detection
    if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:-]+\|/.test(lines[i + 1].trim())) {
      const cols = trimmed.split('|').slice(1, -1).map(c => c.trim());
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const rCells = lines[i].trim().split('|').slice(1, -1).map(c => c.trim());
        rows.push(rCells);
        i++;
      }
      tables.push({ title: currentSec.heading || 'Structured Table', columns: cols, rows });
      continue;
    }

    if (/^#{1,3}\s+/.test(trimmed)) {
      if (currentSec.paragraphs.length > 0 || currentSec.bullets.length > 0) {
        sections.push(currentSec);
      }
      const level = trimmed.startsWith('###') ? 2 : 1;
      currentSec = {
        heading: trimmed.replace(/^#{1,3}\s+/, ''),
        level,
        paragraphs: [],
        bullets: []
      };
    } else if (/^[-*+]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      currentSec.bullets.push(trimmed.replace(/^([-*+]|\d+\.)\s+/, ''));
    } else if (trimmed.length > 0) {
      currentSec.paragraphs.push(trimmed);
    }
    i++;
  }

  if (currentSec.paragraphs.length > 0 || currentSec.bullets.length > 0 || sections.length === 0) {
    sections.push(currentSec);
  }

  return { sections, tables };
}

export const creationStudioService = {
  async fetchCapabilities() {
    try {
      const resp = await fetch('/api/studio/capabilities');
      if (resp.ok) {
        const data = await resp.json();
        return data.capabilities;
      }
    } catch (e) {
      console.warn('[CreationStudio] Capability check fallback:', e);
    }
    return { pdf: true, docx: true, xlsx: true, csv: true, pptx: true, md: true, code: true };
  },

  getDeliverableHistory() {
    return historyStorageService.getDeliverables();
  },

  deleteDeliverable(id) {
    return historyStorageService.deleteDeliverable(id);
  },

  clearHistory() {
    return historyStorageService.clearAllDeliverables();
  },

  /**
   * Deterministic Converter: Security Investigation Lab Record -> Structured Studio Draft
   */
  buildDraftFromSecurityInvestigation(record) {
    if (!record || !record.report) return null;
    const rep = record.report;
    const evidenceRows = (rep.extractedEvidence || []).map(ev => [
      ev.type || 'Indicator',
      ev.value || 'N/A',
      ev.status || 'Observed'
    ]);

    const indicatorRows = (rep.threatIndicators || []).map((ind, idx) => [
      idx + 1,
      ind,
      rep.verdict || 'EVALUATED',
      rep.riskScore ?? 0
    ]);

    const todayStr = new Date().toISOString().slice(0, 10);
    return {
      title: `Security Investigation Dossier — ${record.id}`,
      subtitle: `Forensic Verdict: ${rep.verdict || 'EVALUATED'} (${rep.riskScore ?? 0}/100 · ${rep.riskClassification || 'Evaluated'} Risk)`,
      documentType: 'Security Investigation Report',
      date: todayStr,
      sourceModule: 'Security Lab',
      sourceRecordId: record.id,
      executiveSummary: rep.executiveSummary || 'Forensic investigation report generated from Security Lab findings.',
      metadata: [
        { key: 'Investigation ID', value: record.id },
        { key: 'Investigation Type', value: (record.type || 'general').toUpperCase() },
        { key: 'Recorded Timestamp', value: record.timestamp || record.createdAt || todayStr },
        { key: 'Risk Assessment', value: `${rep.riskScore ?? 0}/100 (${rep.riskClassification || 'Evaluated'})` },
        { key: 'Confidence Level', value: rep.confidenceLevel || 'High' }
      ],
      sections: [
        {
          heading: '1. Submitted Artifact Content',
          level: 1,
          paragraphs: [record.inputContent || '(Uploaded file artifact)'],
          bullets: record.fileMeta ? [`Attached File: ${record.fileMeta.name} (${Math.round((record.fileMeta.size || 0) / 1024)} KB)`] : []
        },
        {
          heading: '2. Detected Threat Indicators & Social Engineering Vectors',
          level: 1,
          paragraphs: [],
          bullets: [
            ...(rep.threatIndicators || []),
            ...(rep.socialEngineering || []).map(s => `Social Engineering: ${s}`),
            ...(rep.urgencyIndicators || []).map(u => `Coercion / Urgency Cue: ${u}`)
          ],
          callout: rep.finalConclusion || `Risk Classification: ${rep.riskClassification}. Exercise strict verification.`
        },
        {
          heading: '3. Recommended Countermeasures & Scope Limitations',
          level: 1,
          paragraphs: [`Scope & Limitations: ${rep.limitations || 'Analysis derived strictly from submitted material.'}`],
          bullets: rep.recommendedActions || []
        }
      ],
      tables: [
        {
          title: 'Extracted Forensic Evidence & Verification Status',
          columns: ['Evidence Field', 'Extracted Value', 'Verification Status'],
          rows: evidenceRows.length > 0 ? evidenceRows : [['Submitted Input', (record.inputContent || '').slice(0, 90), 'Analyzed']]
        }
      ],
      spreadsheet: {
        sheetName: 'Security Evidence',
        columns: ['Evidence Field', 'Extracted Value', 'Verification Status'],
        rows: evidenceRows.length > 0 ? evidenceRows : [['Verdict', rep.verdict || 'SUSPICIOUS', `Score: ${rep.riskScore ?? 0}`]],
        extraSheets: [
          {
            name: 'Threat Indicators',
            columns: ['#', 'Threat Indicator', 'Verdict', 'RiskScore'],
            rows: indicatorRows.length > 0 ? indicatorRows : [[1, 'General Risk Assessment', rep.verdict || 'EVALUATED', rep.riskScore ?? 0]]
          }
        ]
      },
      slides: [
        {
          title: 'Threat Verdict & Risk Score',
          bullets: [
            `Investigation ID: ${record.id}`,
            `Verdict: ${rep.verdict || 'EVALUATED'} (${rep.riskScore ?? 0}/100 — ${rep.riskClassification || 'Evaluated'})`,
            `Category: ${(record.type || 'general').toUpperCase()}`,
            `Confidence Level: ${rep.confidenceLevel || 'High'}`
          ],
          notes: rep.executiveSummary || 'Present executive risk posture clearly.'
        },
        {
          title: 'Key Threat Indicators',
          bullets: (rep.threatIndicators || ['No severe threat markers isolated']).slice(0, 6),
          notes: 'Review each forensic cue detected inside the submitted payload.'
        },
        {
          title: 'Extracted Evidence Inventory',
          table: {
            columns: ['Evidence Field', 'Extracted Value', 'Status'],
            rows: (evidenceRows.length > 0 ? evidenceRows : [['Content', (record.inputContent || '').slice(0, 60), 'Submitted']]).slice(0, 6)
          },
          notes: 'Highlight concrete markers and explicitly mention verification status.'
        },
        {
          title: 'Recommended Countermeasures & Limitations',
          bullets: [
            ...(rep.recommendedActions || []).slice(0, 4),
            `Scope Note: ${rep.limitations || 'Static content evaluation.'}`
          ],
          notes: rep.finalConclusion || 'Advise reporting to official Pakistani authorities (FIA NR3C 1991 / PTA 9000).'
        }
      ],
      code: {
        filename: `${record.id.toLowerCase()}_report.md`,
        language: 'markdown',
        content: `# Security Dossier: ${record.id}\n\n- **Verdict:** ${rep.verdict}\n- **Risk Score:** ${rep.riskScore}/100\n\n## Summary\n${rep.executiveSummary}\n`
      },
      references: ['FIA NR3C Cyber Crime Helpline: 1991', 'PTA Anti-Spam Shortcode: 9000']
    };
  },

  /**
   * Deterministic Converter: Mission Mode Plan -> Structured Studio Draft
   */
  buildDraftFromMission(plan) {
    if (!plan) return null;
    const todayStr = new Date().toISOString().slice(0, 10);
    const taskRows = (plan.tasks || []).map(t => [
      t.id || 'task',
      t.title || 'Milestone',
      t.tool || 'tool',
      t.status || 'Pending',
      t.executionTimeMs ?? 0,
      t.verificationNote || ''
    ]);
    const evRows = (plan.evidence || []).map(e => [
      e.type || 'Evidence',
      e.value || '',
      e.verified ? 'Verified' : 'Observed'
    ]);

    return {
      title: `Mission Deliverable — ${plan.id}`,
      subtitle: `${plan.deliverableType || 'Autonomous Investigation Report'} (${plan.status || 'Completed'})`,
      documentType: plan.deliverableType || 'Mission Completion Report',
      date: todayStr,
      sourceModule: 'Mission Mode',
      sourceRecordId: plan.id,
      executiveSummary: plan.summary || 'Mission Mode multi-tool execution completed.',
      metadata: [
        { key: 'Mission ID', value: plan.id },
        { key: 'Mission Status', value: plan.status || 'Completed' },
        { key: 'Risk Assessment', value: `${plan.riskScore ?? 'N/A'}/100 (${plan.riskClassification || 'Evaluated'})` },
        { key: 'Verdict', value: plan.verdict || 'EVALUATED' }
      ],
      sections: [
        {
          heading: '1. Mission Objective',
          level: 1,
          paragraphs: [plan.goal || 'No objective description supplied.'],
          bullets: []
        },
        {
          heading: '2. Operations Executed vs Unconfigured Checks',
          level: 1,
          paragraphs: [`Investigation Limitations: ${plan.limitations || 'Strictly grounded in executed tool responses.'}`],
          bullets: [
            ...(plan.operationsPerformed || []).map(op => `[EXECUTED] ${op}`),
            ...(plan.checksNotPerformed || []).map(chk => `[NOT PERFORMED] ${chk}`)
          ]
        },
        {
          heading: '3. Actionable Recommendations',
          level: 1,
          paragraphs: [],
          bullets: plan.recommendations || []
        }
      ],
      tables: [
        {
          title: 'Milestone Execution & Verification Log',
          columns: ['Task ID', 'Milestone', 'Tool Used', 'Status', 'Duration (ms)', 'Verification Note'],
          rows: taskRows
        },
        ...(evRows.length > 0 ? [{
          title: 'Verified Evidence Items Captured',
          columns: ['Category', 'Extracted Value', 'Verification'],
          rows: evRows
        }] : [])
      ],
      spreadsheet: {
        sheetName: 'Mission Tasks',
        columns: ['Task ID', 'Milestone', 'Tool Used', 'Status', 'DurationMs', 'Verification Note'],
        rows: taskRows,
        extraSheets: evRows.length > 0 ? [{
          name: 'Captured Evidence',
          columns: ['Category', 'Extracted Value', 'Verification'],
          rows: evRows
        }] : []
      },
      slides: [
        {
          title: 'Mission Objective & Verdict',
          bullets: [
            `Mission ID: ${plan.id}`,
            `Objective: ${(plan.goal || '').slice(0, 140)}`,
            `Status: ${plan.status} | Risk Score: ${plan.riskScore ?? 'N/A'}/100`,
            `Verdict: ${plan.verdict || 'EVALUATED'}`
          ],
          notes: plan.summary || 'Outline mission goal and final verdict.'
        },
        {
          title: 'Tool Execution Pipeline',
          table: {
            columns: ['Milestone', 'Tool', 'Status', 'Duration (ms)'],
            rows: (plan.tasks || []).map(t => [t.title, t.tool, t.status, t.executionTimeMs ?? 0])
          },
          notes: 'Summarize each autonomous step executed via MAHA tool registry.'
        },
        {
          title: 'Verified Evidence & Scope Disclosures',
          bullets: [
            ...(plan.evidence || []).slice(0, 4).map(e => `${e.type}: ${e.value}`),
            ...(plan.checksNotPerformed || []).slice(0, 2).map(c => `Unconfigured Check: ${c}`)
          ],
          notes: plan.limitations || 'Explain tool boundaries and transparent unconfigured checks.'
        },
        {
          title: 'Recommended Actions',
          bullets: (plan.recommendations || ['Review tool outputs before action.']).slice(0, 5),
          notes: 'Closing action items for stakeholder response.'
        }
      ],
      code: {
        filename: `${plan.id.toLowerCase()}_summary.json`,
        language: 'json',
        content: JSON.stringify({ id: plan.id, goal: plan.goal, status: plan.status, verdict: plan.verdict, riskScore: plan.riskScore, tasks: taskRows }, null, 2)
      },
      references: (plan.evidence || []).filter(e => e.type === 'Web Source').map(e => e.value)
    };
  },

  /**
   * Deterministic Converter: General Assistant Chat Session / Message -> Studio Draft
   */
  buildDraftFromChatSession(session, msgIndex = null) {
    if (!session) return null;
    const msgs = session.messages || [];
    let selectedText = '';
    let title = session.title || 'MAHA Assistant Deliverable';

    if (msgIndex !== null && msgs[msgIndex]) {
      selectedText = msgs[msgIndex].text || '';
    } else {
      selectedText = msgs
        .map(m => `### ${m.role === 'user' ? 'User Inquiry' : 'MAHA AI Response'}\n\n${m.text || ''}`)
        .join('\n\n');
    }

    const parsed = parseMarkdownSectionsAndTables(selectedText);
    const firstTbl = parsed.tables[0] || {
      columns: ['Section', 'Summary Content'],
      rows: parsed.sections.map(s => [s.heading, (s.paragraphs.concat(s.bullets)).join(' ').slice(0, 300)])
    };

    // Detect if response contains a code block for Code Studio prefill
    const codeMatch = selectedText.match(/```(\w+)?\s*\n([\s\S]*?)```/);
    const detectedLang = codeMatch ? (codeMatch[1] || 'python').toLowerCase() : 'markdown';
    const extMap = { python: '.py', py: '.py', javascript: '.js', js: '.js', typescript: '.ts', ts: '.ts', html: '.html', css: '.css', json: '.json', sql: '.sql', bash: '.sh', sh: '.sh' };

    return {
      title: title.replace(/\.\.\.$/, ''),
      subtitle: 'Exported from MAHA AI Consultation',
      documentType: 'Consultation Deliverable',
      date: new Date().toISOString().slice(0, 10),
      sourceModule: 'General Assistant',
      sourceRecordId: session.id,
      executiveSummary: (parsed.sections[0]?.paragraphs[0] || selectedText).slice(0, 380),
      metadata: [
        { key: 'Session ID', value: session.id },
        { key: 'Session Date', value: session.createdAt || new Date().toLocaleDateString() }
      ],
      sections: parsed.sections,
      tables: parsed.tables,
      spreadsheet: {
        sheetName: 'Extracted Data',
        columns: firstTbl.columns,
        rows: firstTbl.rows
      },
      slides: parsed.sections.slice(0, 6).map(s => ({
        title: s.heading || 'Key Insights',
        bullets: (s.bullets.length ? s.bullets : s.paragraphs).slice(0, 5),
        notes: (s.paragraphs.concat(s.bullets)).join('\n')
      })),
      code: {
        filename: `assistant_export${extMap[detectedLang] || '.txt'}`,
        language: detectedLang,
        content: codeMatch ? codeMatch[2].trim() : selectedText
      },
      references: []
    };
  },

  /**
   * Deterministic Converter: Deep Research Record (RES-...) -> Studio Draft
   */
  buildDraftFromResearch(researchRecord) {
    if (!researchRecord) return null;
    const base = researchRecord.structuredDraft ? JSON.parse(JSON.stringify(researchRecord.structuredDraft)) : {};
    const sources = researchRecord.sources || [];
    const todayStr = new Date().toISOString().slice(0, 10);

    const sourceRows = sources.map((s, idx) => [
      idx + 1,
      s.title || 'Web Source',
      s.source || 'Live Search',
      s.url || ''
    ]);

    const slides = Array.isArray(base.slides) && base.slides.length > 0 ? base.slides : [
      {
        title: 'Research Scope & Executive Summary',
        bullets: [
          `Topic: ${researchRecord.query}`,
          `Sources Verified: ${sources.length} live web sources`,
          (researchRecord.executiveSummary || base.executiveSummary || '').slice(0, 220)
        ].filter(Boolean),
        notes: researchRecord.executiveSummary || 'Introduce research topic and key verified sources.'
      },
      ...(base.sections || []).slice(0, 4).map(sec => ({
        title: sec.heading || 'Key Research Findings',
        bullets: (sec.bullets && sec.bullets.length ? sec.bullets : sec.paragraphs || []).slice(0, 5),
        notes: (sec.paragraphs || []).concat(sec.bullets || []).join('\n')
      })),
      ...(sourceRows.length > 0 ? [{
        title: 'Collected Live Sources',
        table: { columns: ['#', 'Title', 'Index', 'URL'], rows: sourceRows.slice(0, 6) },
        notes: 'Reference real URLs collected during Deep Research.'
      }] : [])
    ];

    return {
      title: base.title || `Research Briefing: ${researchRecord.query}`,
      subtitle: base.subtitle || `Deep Research Record ${researchRecord.id} (${sources.length} Verified Sources)`,
      documentType: base.documentType || 'Research Report',
      date: todayStr,
      sourceModule: 'Deep Research',
      sourceRecordId: researchRecord.id,
      executiveSummary: researchRecord.executiveSummary || base.executiveSummary || '',
      metadata: base.metadata || [
        { key: 'Research ID', value: researchRecord.id },
        { key: 'Query', value: researchRecord.query },
        { key: 'Live Sources', value: String(sources.length) }
      ],
      sections: base.sections || [],
      tables: base.tables || (sourceRows.length ? [{ title: 'Live Research Sources', columns: ['#', 'Title', 'Index', 'URL'], rows: sourceRows }] : []),
      spreadsheet: base.spreadsheet || {
        sheetName: 'Research Sources',
        columns: ['#', 'Title', 'Index', 'URL'],
        rows: sourceRows.length ? sourceRows : [[1, researchRecord.query, 'Deep Research', 'No URLs']]
      },
      slides,
      code: base.code || {
        filename: `${researchRecord.id.toLowerCase()}_research.md`,
        language: 'markdown',
        content: `# ${base.title || researchRecord.query}\n\n${researchRecord.executiveSummary || ''}\n`
      },
      references: sources.map(s => `${s.title} - ${s.url}`)
    };
  },

  /**
   * Deterministic Converter: Document Intelligence Record (DOC-...) -> Studio Draft
   */
  buildDraftFromDocIntel(docRecord) {
    if (!docRecord) return null;
    const base = docRecord.structuredDraft ? JSON.parse(JSON.stringify(docRecord.structuredDraft)) : {};
    const ent = docRecord.entities || {};
    const todayStr = new Date().toISOString().slice(0, 10);

    const entityRows = [
      ['URLs', (ent.urls || []).join(', ') || 'None'],
      ['Emails', (ent.emails || []).join(', ') || 'None'],
      ['Phone Numbers', (ent.phoneNumbers || []).join(', ') || 'None'],
      ['Shortcodes', (ent.shortcodes || []).join(', ') || 'None'],
      ['Monetary Amounts', (ent.monetaryAmounts || []).join(', ') || 'None'],
      ['Urgency Cues', (ent.urgencyCues || []).join(', ') || 'None']
    ];

    return {
      title: base.title || `Document Analysis: ${docRecord.fileName}`,
      subtitle: base.subtitle || `Document Intelligence Record ${docRecord.id}`,
      documentType: base.documentType || 'Executive Summary',
      date: todayStr,
      sourceModule: 'Document Intelligence',
      sourceRecordId: docRecord.id,
      executiveSummary: docRecord.executiveSummary || base.executiveSummary || '',
      metadata: [
        { key: 'Document ID', value: docRecord.id },
        { key: 'Source File', value: docRecord.fileName },
        { key: 'Length', value: `${docRecord.charCount || 0} characters` }
      ],
      sections: base.sections || [],
      tables: base.tables && base.tables.length ? base.tables : [
        { title: 'Extracted Document Entities', columns: ['Category', 'Values'], rows: entityRows }
      ],
      spreadsheet: base.spreadsheet || {
        sheetName: 'Document Entities',
        columns: ['Category', 'Values'],
        rows: entityRows
      },
      slides: base.slides || [
        {
          title: `Document Overview: ${docRecord.fileName}`,
          bullets: [docRecord.executiveSummary || 'Structured analysis completed.', `Document ID: ${docRecord.id}`],
          notes: docRecord.executiveSummary || ''
        },
        {
          title: 'Extracted Entities',
          table: { columns: ['Category', 'Values'], rows: entityRows },
          notes: 'Deterministic entity markers extracted from submitted text.'
        }
      ],
      code: base.code || {
        filename: `${docRecord.id.toLowerCase()}_summary.md`,
        language: 'markdown',
        content: `# ${docRecord.fileName}\n\n${docRecord.executiveSummary || ''}\n`
      },
      references: []
    };
  },

  /**
   * AI Content Generation + Optional Deep Research via Backend /api/studio/generate
   */
  async generateDraft({
    instruction,
    sourceText,
    sourceModule = 'Creation Studio',
    sourceRecordId = '',
    category = 'document',
    templateId = 'report',
    format = 'pdf',
    codeExt = '.py',
    runDeepResearch = false,
    apiKey = '',
    model = 'gemini-flash-lite-latest'
  }) {
    const resp = await fetch('/api/studio/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey,
        model,
        instruction,
        sourceText,
        sourceModule,
        sourceRecordId,
        category,
        templateId,
        format,
        codeExt,
        runDeepResearch
      })
    });

    const data = await resp.json();
    if (!resp.ok || !data.success || !data.draft) {
      throw new Error(data.error || `Generation failed (HTTP ${resp.status})`);
    }
    return data;
  },

  /**
   * Generate genuine binary deliverable, verify validation report, download & persist history
   */
  async exportAndSaveDeliverable({
    draft,
    format,
    filename,
    codeExt = '.py',
    category = 'document',
    templateId = 'report',
    existingHistoryId = null
  }) {
    if (!draft) {
      throw new Error('No deliverable content is loaded in the editor.');
    }

    const safeFilename = sanitizeClientFilename(filename || draft.title, format, codeExt);
    const resp = await fetch('/api/studio/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        draft,
        format,
        filename: safeFilename,
        codeExt
      })
    });

    const data = await resp.json();
    if (!resp.ok || !data.success || !data.validated || !data.fileBase64) {
      throw new Error(data.error || `Export validation failed (HTTP ${resp.status})`);
    }

    // Trigger real browser download ONLY after server validation passed
    triggerBrowserDownload(data.fileBase64, data.mimeType, data.filename);

    const recordId = existingHistoryId || ('STD-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000));
    const historyRecord = {
      id: recordId,
      fileName: data.filename,
      fileType: data.format,
      category,
      templateId,
      mimeType: data.mimeType,
      sizeBytes: data.sizeBytes,
      sourceModule: draft.sourceModule || 'Creation Studio',
      sourceRecordId: draft.sourceRecordId || null,
      exportStatus: 'Validated & Exported',
      validationSummary: data.validationReport?.summary || 'Validated deliverable',
      validationReport: data.validationReport,
      structuredContent: draft,
      createdAt: new Date().toISOString()
    };

    // Save binary blob in IndexedDB for instant offline re-download
    try {
      await historyStorageService.storeFileBlob('STD_FILE_' + recordId, {
        fileBase64: data.fileBase64,
        mimeType: data.mimeType,
        filename: data.filename
      }, { recordId, format: data.format });
    } catch (idbErr) {
      console.warn('[CreationStudio] IndexedDB binary cache notice:', idbErr);
    }

    historyStorageService.saveDeliverable(historyRecord);

    // Link deliverable back to originating source record (Mission, Security Lab, Research, Document Intel)
    if (draft.sourceRecordId) {
      historyStorageService.linkDeliverableToSource(
        draft.sourceModule || 'Creation Studio',
        draft.sourceRecordId,
        {
          id: recordId,
          fileName: data.filename,
          fileType: data.format,
          createdAt: historyRecord.createdAt
        }
      );
    }

    return {
      record: historyRecord,
      exportData: data
    };
  },

  /**
   * Re-download saved deliverable from IndexedDB or regenerate cleanly from saved draft
   */
  async downloadSavedDeliverable(record) {
    if (!record) throw new Error('Deliverable record not found.');
    const cached = await historyStorageService.getFileBlob('STD_FILE_' + record.id);
    if (cached && cached.fileBase64) {
      triggerBrowserDownload(cached.fileBase64, cached.mimeType || record.mimeType, cached.filename || record.fileName);
      return { fromCache: true, filename: cached.filename || record.fileName };
    }
    if (record.structuredContent) {
      const res = await this.exportAndSaveDeliverable({
        draft: record.structuredContent,
        format: record.fileType,
        filename: record.fileName,
        category: record.category,
        templateId: record.templateId,
        existingHistoryId: record.id
      });
      return { fromCache: false, filename: res.record.fileName };
    }
    throw new Error('Saved file binary and structured content are unavailable for this record.');
  }
};
