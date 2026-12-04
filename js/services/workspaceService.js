/**
 * MAHA AI - Unified Workspace Context, Deep Research & Document Intelligence Service
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 * Coordinates shared context, real web research, document entity analysis, and cross-module records.
 */
import { historyStorageService } from './historyStorageService.js';
import { store } from '../store.js';

export const workspaceService = {
  /**
   * Deep Research Engine: Live Web Search + Structured AI Synthesis
   */
  async runDeepResearch({ query, focusNote = '', apiKey = '', model = 'gemini-flash-lite-latest' }) {
    const cleanQuery = (query || '').trim();
    if (!cleanQuery) {
      throw new Error('Please enter a topic or research question.');
    }

    const researchId = 'RES-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000);
    const nowIso = new Date().toISOString();

    // 1. Live Web Search via backend tool
    let searchResults = [];
    let searchErrors = [];
    try {
      const wsResp = await fetch('/api/tools/web-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: cleanQuery })
      });
      if (wsResp.ok) {
        const wsData = await wsResp.json();
        searchResults = Array.isArray(wsData.results) ? wsData.results : [];
        if (wsData.errors) searchErrors = wsData.errors;
      } else {
        searchErrors.push(`Web search returned HTTP ${wsResp.status}`);
      }
    } catch (err) {
      searchErrors.push(`Web search unavailable: ${err.message}`);
    }

    const sourceBlock = searchResults.length > 0
      ? searchResults.map((r, i) => `[Source ${i + 1}] ${r.title}\nURL: ${r.url}\nSnippet: ${r.snippet || 'N/A'}\nOrigin: ${r.source || 'Web'}`).join('\n\n')
      : 'No live web search results were retrieved.';

    // 2. Structured Synthesis via /api/studio/generate
    let synthesized = null;
    let synthesisError = null;
    try {
      const genResp = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey,
          model,
          instruction: `Synthesize a rigorous Deep Research dossier on: "${cleanQuery}". ${focusNote ? 'Focus: ' + focusNote : ''} Preserve exact source URLs and findings. Do not invent facts or statistics not present in the sources.`,
          sourceText: sourceBlock,
          sourceModule: 'Deep Research',
          sourceRecordId: researchId,
          category: 'document',
          templateId: 'research_report',
          format: 'pdf',
          runDeepResearch: false
        })
      });
      if (genResp.ok) {
        const genData = await genResp.json();
        if (genData.success && genData.draft) {
          synthesized = genData.draft;
        }
      } else {
        const errData = await genResp.json().catch(() => ({}));
        synthesisError = errData.error || `HTTP ${genResp.status}`;
      }
    } catch (err) {
      synthesisError = err.message;
    }

    if (!synthesized) {
      synthesized = {
        title: `Research Findings: ${cleanQuery.slice(0, 64)}`,
        subtitle: searchResults.length > 0 ? `${searchResults.length} Live Sources Collected` : 'Research Scope Notice',
        documentType: 'Research Report',
        executiveSummary: searchResults.length > 0
          ? `Live search collected ${searchResults.length} web sources for "${cleanQuery}". Review extracted snippets and source links below.`
          : `No live web sources were retrieved for "${cleanQuery}" (${searchErrors.join('; ') || 'No matches'}).`,
        sections: [
          {
            heading: 'Collected Source Findings',
            level: 1,
            paragraphs: searchResults.map(r => `${r.title}: ${r.snippet || 'No snippet available.'}`),
            bullets: searchResults.map(r => `${r.title} (${r.url})`),
            callout: synthesisError ? `AI synthesis notice: ${synthesisError}. Raw verified search sources preserved.` : ''
          }
        ],
        tables: [
          {
            title: 'Verified Search Sources',
            columns: ['Title', 'Source', 'URL'],
            rows: searchResults.map(r => [r.title || 'Source', r.source || 'Web', r.url || ''])
          }
        ],
        references: searchResults.map(r => `${r.title} - ${r.url}`)
      };
    }

    const record = {
      id: researchId,
      query: cleanQuery,
      focusNote,
      title: synthesized.title || `Research: ${cleanQuery.slice(0, 50)}`,
      executiveSummary: synthesized.executiveSummary || '',
      sources: searchResults,
      searchErrors: searchErrors.length ? searchErrors : null,
      structuredDraft: synthesized,
      status: searchResults.length > 0 ? 'Completed' : (synthesisError ? 'Partial' : 'Completed'),
      linkedDeliverables: [],
      createdAt: nowIso,
      updatedAt: nowIso
    };

    historyStorageService.saveResearch(record);
    return record;
  },

  /**
   * Document Intelligence Engine: Entity Extraction + Structured Executive Analysis
   */
  async runDocumentIntelligence({ fileName = 'Submitted Document', textContent = '', instruction = '', apiKey = '', model = 'gemini-flash-lite-latest' }) {
    const cleanText = (textContent || '').trim();
    if (!cleanText) {
      throw new Error('Please upload a text/CSV/Markdown document or paste document content to analyze.');
    }

    const docId = 'DOC-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000);
    const nowIso = new Date().toISOString();

    // 1. Genuine Entity Extraction via /api/tools/analyze-doc
    let entities = {};
    try {
      const entResp = await fetch('/api/tools/analyze-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText })
      });
      if (entResp.ok) {
        const entData = await entResp.json();
        entities = entData.entities || {};
      }
    } catch (err) {
      console.warn('[DocumentIntel] Entity extraction fallback:', err);
    }

    // 2. Structured Document Synthesis via /api/studio/generate
    let structured = null;
    try {
      const genResp = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey,
          model,
          instruction: instruction || `Analyze "${fileName}" and extract an accurate executive summary, key findings, and structured data tables without inventing facts.`,
          sourceText: cleanText,
          sourceModule: 'Document Intelligence',
          sourceRecordId: docId,
          category: 'document',
          templateId: 'report',
          format: 'pdf',
          runDeepResearch: false
        })
      });
      if (genResp.ok) {
        const genData = await genResp.json();
        if (genData.success && genData.draft) {
          structured = genData.draft;
        }
      }
    } catch (err) {
      console.warn('[DocumentIntel] Synthesis fallback:', err);
    }

    if (!structured) {
      const entityRows = [
        ['URLs Detected', (entities.urls || []).join(', ') || 'None'],
        ['Emails Detected', (entities.emails || []).join(', ') || 'None'],
        ['Phone Numbers', (entities.phoneNumbers || []).join(', ') || 'None'],
        ['Monetary Amounts', (entities.monetaryAmounts || []).join(', ') || 'None'],
        ['Urgency Cues', (entities.urgencyCues || []).join(', ') || 'None'],
        ['Character Length', String(cleanText.length)]
      ];
      structured = {
        title: `Document Analysis: ${fileName}`,
        subtitle: `Extracted ${Object.values(entities).filter(v => Array.isArray(v)).reduce((a, b) => a + b.length, 0)} structured markers`,
        documentType: 'Document Intelligence Summary',
        executiveSummary: `Analyzed "${fileName}" (${cleanText.length} characters). Key markers and structured sections have been isolated below.`,
        sections: [
          {
            heading: 'Document Content Overview',
            level: 1,
            paragraphs: [cleanText.slice(0, 2500)],
            bullets: []
          }
        ],
        tables: [
          {
            title: 'Extracted Document Entities',
            columns: ['Entity Category', 'Extracted Values'],
            rows: entityRows
          }
        ]
      };
    }

    const record = {
      id: docId,
      fileName,
      charCount: cleanText.length,
      entities,
      executiveSummary: structured.executiveSummary || '',
      structuredDraft: structured,
      rawExcerpt: cleanText.slice(0, 4000),
      status: 'Completed',
      linkedDeliverables: [],
      createdAt: nowIso,
      updatedAt: nowIso
    };

    historyStorageService.saveDocIntel(record);
    return record;
  },

  /**
   * Unified Workspace Overview Feed across all 6 MAHA modules
   */
  getUnifiedOverview() {
    const missions = historyStorageService.getMissions();
    const investigations = historyStorageService.getInvestigations();
    const research = historyStorageService.getResearchRecords();
    const docs = historyStorageService.getDocIntelRecords();
    const deliverables = historyStorageService.getDeliverables();
    const chats = (store.getState().chatSessions || []).filter(s => s.messages && s.messages.length > 0);

    const activeTasks = missions.filter(m => m.status === 'Running' || m.status === 'Stopped' || m.status === 'Pending');

    return {
      counts: {
        chats: chats.length,
        missions: missions.length,
        investigations: investigations.length,
        research: research.length,
        docs: docs.length,
        deliverables: deliverables.length
      },
      activeTasks,
      recentMissions: missions.slice(0, 4),
      recentInvestigations: investigations.slice(0, 4),
      recentResearch: research.slice(0, 4),
      recentDocs: docs.slice(0, 4),
      recentDeliverables: deliverables.slice(0, 5),
      recentChats: chats.slice(0, 4)
    };
  }
};
