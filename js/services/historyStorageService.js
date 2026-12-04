/**
 * MAHA AI - Persistent History & Storage Management Service
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 * Features:
 *  - Safe LocalStorage wrapper with JSON corruption recovery
 *  - Schema versioning & automatic migration
 *  - LocalStorage quota error handling
 *  - IndexedDB storage for large file attachments
 *  - Automatic secret sanitization (zero API keys/passwords stored)
 *  - Separate Mission Mode and Security Investigation stores
 */

const STORAGE_VERSION = 4;
const VERSION_KEY = 'maha_history_version';
const MISSION_KEY = 'maha_mission_history';
const SECURITY_KEY = 'maha_security_investigations';
const STUDIO_KEY = 'maha_creation_studio_history';
const RESEARCH_KEY = 'maha_deep_research_history';
const DOC_INTEL_KEY = 'maha_document_intel_history';
const WORKFLOW_KEY = 'maha_intelligent_workflows';
const SECURITY_WORKSPACE_KEY = 'maha_security_workspaces';
const ACTIVE_SW_ID_KEY = 'maha_active_security_workspace_id';
const MAX_LOCAL_RECORDS = 100;

// In-memory fallback if LocalStorage is unavailable or disabled
const memoryFallback = {
  [MISSION_KEY]: [],
  [SECURITY_KEY]: [],
  [STUDIO_KEY]: [],
  [RESEARCH_KEY]: [],
  [DOC_INTEL_KEY]: [],
  [WORKFLOW_KEY]: []
};

// Safe JSON parse with corruption recovery
function safeJsonParse(raw, defaultVal = []) {
  if (!raw || typeof raw !== 'string') return defaultVal;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultVal;
  } catch (err) {
    console.warn('[HistoryStorage] Corrupted storage data detected. Initializing safe fallback:', err);
    return defaultVal;
  }
}

// Secret sanitizer: strips API keys, passwords, and tokens before persistence
function sanitizeRecord(data) {
  if (!data || typeof data !== 'object') return data;
  const clone = JSON.parse(JSON.stringify(data));

  function cleanObject(obj) {
    if (!obj || typeof obj !== 'object') return;
    for (const key of Object.keys(obj)) {
      const lower = key.toLowerCase();
      if (
        lower.includes('apikey') ||
        lower.includes('api_key') ||
        lower.includes('password') ||
        lower.includes('token') ||
        lower.includes('secret') ||
        lower.includes('authorization') ||
        lower.includes('bearer')
      ) {
        delete obj[key];
      } else if (typeof obj[key] === 'string') {
        obj[key] = obj[key]
          .replace(/AIza[0-9A-Za-z\-_]{35}/g, '[REDACTED_API_KEY]')
          .replace(/AQ\.[A-Za-z0-9\-_]{30,}/g, '[REDACTED_API_KEY]');
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        cleanObject(obj[key]);
      }
    }
  }

  cleanObject(clone);
  return clone;
}

// Low-level LocalStorage writer with QuotaExceededError protection
function safeSetStorage(key, value) {
  const serialized = JSON.stringify(value);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, serialized);
      return true;
    }
  } catch (err) {
    if (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014) {
      console.warn(`[HistoryStorage] LocalStorage quota exceeded for key "${key}". Pruning oldest records...`);
      try {
        if (Array.isArray(value) && value.length > 10) {
          // Prune oldest 20% to free up quota
          const pruned = value.slice(0, Math.floor(value.length * 0.8));
          localStorage.setItem(key, JSON.stringify(pruned));
          return true;
        }
      } catch (pruneErr) {
        console.error('[HistoryStorage] Failed to save even after pruning:', pruneErr);
      }
      alert('Storage Quota Warning: Browser LocalStorage is nearly full. Some older history entries were trimmed to preserve recent records.');
    } else {
      console.error(`[HistoryStorage] LocalStorage write error for "${key}":`, err);
    }
  }
  memoryFallback[key] = value;
  return false;
}

function safeGetStorage(key) {
  try {
    if (typeof localStorage !== 'undefined') {
      const item = localStorage.getItem(key);
      if (item !== null) {
        return safeJsonParse(item, []);
      }
    }
  } catch (err) {
    console.warn(`[HistoryStorage] LocalStorage read error for "${key}":`, err);
  }
  return memoryFallback[key] || [];
}

// Schema Migration Handler
function runMigrations() {
  try {
    let currentVersion = 0;
    if (typeof localStorage !== 'undefined') {
      const v = localStorage.getItem(VERSION_KEY);
      if (v !== null) currentVersion = parseInt(v, 10) || 0;
    }

    if (currentVersion < 1) {
      // Migrate legacy investigations if any
      const legacyInvs = safeGetStorage(SECURITY_KEY);
      let migrated = false;
      const updated = legacyInvs.map(item => {
        if (!item.createdAt) {
          migrated = true;
          return {
            ...item,
            createdAt: item.timestamp ? new Date(item.timestamp).toISOString() : new Date().toISOString(),
            updatedAt: item.timestamp ? new Date(item.timestamp).toISOString() : new Date().toISOString(),
            status: item.status || 'Completed'
          };
        }
        return item;
      });

      if (migrated) {
        safeSetStorage(SECURITY_KEY, updated);
      }

      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(VERSION_KEY, String(STORAGE_VERSION));
      }
    }
  } catch (e) {
    console.warn('[HistoryStorage] Migration check notice:', e);
  }
}

// Run migrations on module evaluation
runMigrations();

// IndexedDB Helper for large file attachments
const IDB_NAME = 'MahaStorageVault';
const IDB_STORE = 'attachments';
let idbPromise = null;

function getIndexedDB() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (!idbPromise) {
    idbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          console.warn('[HistoryStorage] IndexedDB unavailable, continuing with metadata storage');
          resolve(null);
        };
      } catch (err) {
        resolve(null);
      }
    });
  }
  return idbPromise;
}

export const historyStorageService = {
  // -------------------------------------------------------------------------
  // IndexedDB File Attachment Vault
  // -------------------------------------------------------------------------
  async storeFileBlob(id, fileBlobOrData, meta = {}) {
    const db = await getIndexedDB();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        store.put({ id, data: fileBlobOrData, meta, savedAt: new Date().toISOString() });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (err) {
        resolve(false);
      }
    });
  },

  async getFileBlob(id) {
    const db = await getIndexedDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result ? req.result.data : null);
        req.onerror = () => resolve(null);
      } catch (err) {
        resolve(null);
      }
    });
  },

  async deleteFileBlob(id) {
    const db = await getIndexedDB();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        store.delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (err) {
        resolve(false);
      }
    });
  },

  // -------------------------------------------------------------------------
  // Mission Mode History CRUD
  // -------------------------------------------------------------------------
  getMissions() {
    const list = safeGetStorage(MISSION_KEY);
    // Sort latest first
    return list.sort((a, b) => {
      const dateA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const dateB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return dateB - dateA;
    });
  },

  getMissionById(id) {
    if (!id) return null;
    const list = this.getMissions();
    return list.find(m => m.id === id) || null;
  },

  saveMission(missionRecord) {
    if (!missionRecord || !missionRecord.id) return null;
    const sanitized = sanitizeRecord(missionRecord);
    if (!sanitized.ownerId) sanitized.ownerId = 'guest_local';
    const nowIso = new Date().toISOString();

    if (!sanitized.createdAt) sanitized.createdAt = nowIso;
    sanitized.updatedAt = nowIso;

    let list = safeGetStorage(MISSION_KEY);
    const existingIndex = list.findIndex(m => m.id === sanitized.id);

    if (existingIndex >= 0) {
      // Update in place preserving initial creation date
      sanitized.createdAt = list[existingIndex].createdAt || sanitized.createdAt;
      list[existingIndex] = sanitized;
    } else {
      // Add new record at front
      list.unshift(sanitized);
    }

    if (list.length > MAX_LOCAL_RECORDS) {
      list = list.slice(0, MAX_LOCAL_RECORDS);
    }

    safeSetStorage(MISSION_KEY, list);
    return sanitized;
  },

  updateMission(id, updates) {
    if (!id || !updates) return null;
    let list = safeGetStorage(MISSION_KEY);
    const index = list.findIndex(m => m.id === id);
    if (index === -1) return null;

    const sanitizedUpdates = sanitizeRecord(updates);
    const nowIso = new Date().toISOString();
    list[index] = {
      ...list[index],
      ...sanitizedUpdates,
      updatedAt: nowIso
    };

    safeSetStorage(MISSION_KEY, list);
    return list[index];
  },

  deleteMission(id) {
    if (!id) return false;
    let list = safeGetStorage(MISSION_KEY);
    const initialLen = list.length;
    list = list.filter(m => m.id !== id);
    if (list.length !== initialLen) {
      safeSetStorage(MISSION_KEY, list);
      return true;
    }
    return false;
  },

  clearAllMissions() {
    safeSetStorage(MISSION_KEY, []);
    return true;
  },

  // -------------------------------------------------------------------------
  // Security Investigation Lab History CRUD
  // -------------------------------------------------------------------------
  getInvestigations() {
    const list = safeGetStorage(SECURITY_KEY);
    return list.sort((a, b) => {
      const dateA = new Date(a.updatedAt || a.createdAt || a.timestamp || 0).getTime();
      const dateB = new Date(b.updatedAt || b.createdAt || b.timestamp || 0).getTime();
      return dateB - dateA;
    });
  },

  getInvestigationById(id) {
    if (!id) return null;
    const list = this.getInvestigations();
    return list.find(inv => inv.id === id) || null;
  },

  saveInvestigation(record) {
    if (!record || !record.id) return null;
    const sanitized = sanitizeRecord(record);
    const nowIso = new Date().toISOString();

    if (!sanitized.createdAt) sanitized.createdAt = nowIso;
    sanitized.updatedAt = nowIso;
    if (!sanitized.status) sanitized.status = 'Completed';

    let list = safeGetStorage(SECURITY_KEY);
    const existingIndex = list.findIndex(inv => inv.id === sanitized.id);

    if (existingIndex >= 0) {
      sanitized.createdAt = list[existingIndex].createdAt || sanitized.createdAt;
      list[existingIndex] = sanitized;
    } else {
      list.unshift(sanitized);
    }

    if (list.length > MAX_LOCAL_RECORDS) {
      list = list.slice(0, MAX_LOCAL_RECORDS);
    }

    safeSetStorage(SECURITY_KEY, list);
    return sanitized;
  },

  updateInvestigation(id, updates) {
    if (!id || !updates) return null;
    let list = safeGetStorage(SECURITY_KEY);
    const index = list.findIndex(inv => inv.id === id);
    if (index === -1) return null;

    const sanitizedUpdates = sanitizeRecord(updates);
    list[index] = {
      ...list[index],
      ...sanitizedUpdates,
      updatedAt: new Date().toISOString()
    };

    safeSetStorage(SECURITY_KEY, list);
    return list[index];
  },

  deleteInvestigation(id) {
    if (!id) return false;
    let list = safeGetStorage(SECURITY_KEY);
    const initialLen = list.length;
    list = list.filter(inv => inv.id !== id);
    if (list.length !== initialLen) {
      safeSetStorage(SECURITY_KEY, list);
      this.deleteFileBlob(id); // Clean up any indexedDB blob
      return true;
    }
    return false;
  },

  clearAllInvestigations() {
    safeSetStorage(SECURITY_KEY, []);
    return true;
  },

  // -------------------------------------------------------------------------
  // Creation Studio Deliverable History CRUD
  // -------------------------------------------------------------------------
  getDeliverables() {
    const list = safeGetStorage(STUDIO_KEY);
    return list.sort((a, b) => {
      const dateA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const dateB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return dateB - dateA;
    });
  },

  getDeliverableById(id) {
    if (!id) return null;
    const list = this.getDeliverables();
    return list.find(d => d.id === id) || null;
  },

  saveDeliverable(record) {
    if (!record || !record.id) return null;
    const sanitized = sanitizeRecord(record);
    const nowIso = new Date().toISOString();

    if (!sanitized.createdAt) sanitized.createdAt = nowIso;
    sanitized.updatedAt = nowIso;

    let list = safeGetStorage(STUDIO_KEY);
    const existingIndex = list.findIndex(d => d.id === sanitized.id);

    if (existingIndex >= 0) {
      sanitized.createdAt = list[existingIndex].createdAt || sanitized.createdAt;
      list[existingIndex] = sanitized;
    } else {
      list.unshift(sanitized);
    }

    if (list.length > MAX_LOCAL_RECORDS) {
      list = list.slice(0, MAX_LOCAL_RECORDS);
    }

    safeSetStorage(STUDIO_KEY, list);
    return sanitized;
  },

  deleteDeliverable(id) {
    if (!id) return false;
    let list = safeGetStorage(STUDIO_KEY);
    const initialLen = list.length;
    list = list.filter(d => d.id !== id);
    if (list.length !== initialLen) {
      safeSetStorage(STUDIO_KEY, list);
      this.deleteFileBlob('STD_FILE_' + id);
      return true;
    }
    return false;
  },

  clearAllDeliverables() {
    const list = safeGetStorage(STUDIO_KEY);
    list.forEach(d => {
      if (d && d.id) this.deleteFileBlob('STD_FILE_' + d.id);
    });
    safeSetStorage(STUDIO_KEY, []);
    return true;
  },

  // -------------------------------------------------------------------------
  // Deep Research History CRUD
  // -------------------------------------------------------------------------
  getResearchRecords() {
    const list = safeGetStorage(RESEARCH_KEY);
    return list.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());
  },

  getResearchById(id) {
    if (!id) return null;
    return this.getResearchRecords().find(r => r.id === id) || null;
  },

  saveResearch(record) {
    if (!record || !record.id) return null;
    const sanitized = sanitizeRecord(record);
    const nowIso = new Date().toISOString();
    if (!sanitized.createdAt) sanitized.createdAt = nowIso;
    sanitized.updatedAt = nowIso;

    let list = safeGetStorage(RESEARCH_KEY);
    const idx = list.findIndex(r => r.id === sanitized.id);
    if (idx >= 0) {
      sanitized.createdAt = list[idx].createdAt || sanitized.createdAt;
      list[idx] = sanitized;
    } else {
      list.unshift(sanitized);
    }
    if (list.length > MAX_LOCAL_RECORDS) list = list.slice(0, MAX_LOCAL_RECORDS);
    safeSetStorage(RESEARCH_KEY, list);
    return sanitized;
  },

  deleteResearch(id) {
    if (!id) return false;
    let list = safeGetStorage(RESEARCH_KEY);
    const next = list.filter(r => r.id !== id);
    if (next.length !== list.length) {
      safeSetStorage(RESEARCH_KEY, next);
      return true;
    }
    return false;
  },

  // -------------------------------------------------------------------------
  // Document Intelligence History CRUD
  // -------------------------------------------------------------------------
  getDocIntelRecords() {
    const list = safeGetStorage(DOC_INTEL_KEY);
    return list.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());
  },

  getDocIntelById(id) {
    if (!id) return null;
    return this.getDocIntelRecords().find(d => d.id === id) || null;
  },

  saveDocIntel(record) {
    if (!record || !record.id) return null;
    const sanitized = sanitizeRecord(record);
    const nowIso = new Date().toISOString();
    if (!sanitized.createdAt) sanitized.createdAt = nowIso;
    sanitized.updatedAt = nowIso;

    let list = safeGetStorage(DOC_INTEL_KEY);
    const idx = list.findIndex(d => d.id === sanitized.id);
    if (idx >= 0) {
      sanitized.createdAt = list[idx].createdAt || sanitized.createdAt;
      list[idx] = sanitized;
    } else {
      list.unshift(sanitized);
    }
    if (list.length > MAX_LOCAL_RECORDS) list = list.slice(0, MAX_LOCAL_RECORDS);
    safeSetStorage(DOC_INTEL_KEY, list);
    return sanitized;
  },

  deleteDocIntel(id) {
    if (!id) return false;
    let list = safeGetStorage(DOC_INTEL_KEY);
    const next = list.filter(d => d.id !== id);
    if (next.length !== list.length) {
      safeSetStorage(DOC_INTEL_KEY, next);
      return true;
    }
    return false;
  },

  // -------------------------------------------------------------------------
  // Cross-Module Relationship Linker (Source Record <-> Creation Studio Output)
  // -------------------------------------------------------------------------
  linkDeliverableToSource(sourceModule, sourceRecordId, deliverableRef) {
    if (!sourceRecordId || !deliverableRef || !deliverableRef.id) return false;
    const modLower = (sourceModule || '').toLowerCase();

    const attachLink = (record) => {
      const existing = Array.isArray(record.linkedDeliverables) ? [...record.linkedDeliverables] : [];
      if (!existing.some(item => item.id === deliverableRef.id)) {
        existing.unshift(deliverableRef);
      }
      return { linkedDeliverables: existing };
    };

    if (modLower.includes('mission') || sourceRecordId.startsWith('MSN-')) {
      const m = this.getMissionById(sourceRecordId);
      if (m) {
        this.updateMission(sourceRecordId, attachLink(m));
        return true;
      }
    } else if (modLower.includes('security') || sourceRecordId.startsWith('INV-')) {
      const inv = this.getInvestigationById(sourceRecordId);
      if (inv) {
        this.updateInvestigation(sourceRecordId, attachLink(inv));
        return true;
      }
    } else if (modLower.includes('research') || sourceRecordId.startsWith('RES-')) {
      const res = this.getResearchById(sourceRecordId);
      if (res) {
        this.saveResearch({ ...res, ...attachLink(res) });
        return true;
      }
      } else if (modLower.includes('document') || sourceRecordId.startsWith('DOC-')) {
      const doc = this.getDocIntelById(sourceRecordId);
      if (doc) {
        this.saveDocIntel({ ...doc, ...attachLink(doc) });
        return true;
      }
    }
    return false;
  },

  // -------------------------------------------------------------------------
  // MAHA Intelligent Workflow History CRUD (Account-Ready ownerId Schema)
  // -------------------------------------------------------------------------
  getWorkflows() {
    const list = safeGetStorage(WORKFLOW_KEY);
    return list.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());
  },

  getWorkflowById(id) {
    if (!id) return null;
    return this.getWorkflows().find(w => w.id === id) || null;
  },

  saveWorkflow(workflowRecord) {
    if (!workflowRecord || !workflowRecord.id) return null;
    const sanitized = sanitizeRecord(workflowRecord);
    if (!sanitized.ownerId) sanitized.ownerId = 'guest_local';
    const nowIso = new Date().toISOString();
    if (!sanitized.createdAt) sanitized.createdAt = nowIso;
    sanitized.updatedAt = nowIso;

    let list = safeGetStorage(WORKFLOW_KEY);
    const idx = list.findIndex(w => w.id === sanitized.id);
    if (idx >= 0) {
      sanitized.createdAt = list[idx].createdAt || sanitized.createdAt;
      list[idx] = sanitized;
    } else {
      list.unshift(sanitized);
    }
    if (list.length > MAX_LOCAL_RECORDS) list = list.slice(0, MAX_LOCAL_RECORDS);
    safeSetStorage(WORKFLOW_KEY, list);
    return sanitized;
  },

  deleteWorkflow(id) {
    if (!id) return false;
    let list = safeGetStorage(WORKFLOW_KEY);
    const next = list.filter(w => w.id !== id);
    if (next.length !== list.length) {
      safeSetStorage(WORKFLOW_KEY, next);
      return true;
    }
    return false;
  },

  clearAllWorkflows() {
    safeSetStorage(WORKFLOW_KEY, []);
    return true;
  },

  // -------------------------------------------------------------------------
  // 7-Step Security Workspace History CRUD (No empty drafts, IndexedDB-safe)
  // -------------------------------------------------------------------------
  getSecurityWorkspaces() {
    const list = safeGetStorage(SECURITY_WORKSPACE_KEY);
    return list.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());
  },

  getSecurityWorkspaceById(id) {
    if (!id) return null;
    return this.getSecurityWorkspaces().find(w => w.id === id) || null;
  },

  saveSecurityWorkspace(wsRecord) {
    if (!wsRecord || !wsRecord.id) return null;
    const hasInput = Boolean(
      (wsRecord.input?.url || '').trim() ||
      (wsRecord.input?.message || '').trim() ||
      (wsRecord.input?.evidenceList || []).length > 0
    );
    const hasCompletedAny = Object.values(wsRecord.steps || {}).some(s => s && (s.status === 'Completed' || s.status === 'SKIPPED'));
    if (!hasInput && !hasCompletedAny) {
      return null; // Do not save empty/abandoned drafts
    }

    const sanitized = sanitizeRecord(wsRecord);
    // Strip raw base64 from localStorage copy (IndexedDB stores heavy blobs)
    if (sanitized.input && Array.isArray(sanitized.input.evidenceList)) {
      sanitized.input.evidenceList = sanitized.input.evidenceList.map(ev => ({
        id: ev.id,
        name: ev.name,
        type: ev.type,
        size: ev.size,
        isDocument: Boolean(ev.isDocument),
        hasBlob: Boolean(ev.base64 || ev.hasBlob)
      }));
    }
    if (!sanitized.ownerId) sanitized.ownerId = 'guest_local';
    const nowIso = new Date().toISOString();
    if (!sanitized.createdAt) sanitized.createdAt = nowIso;
    sanitized.updatedAt = nowIso;

    let list = safeGetStorage(SECURITY_WORKSPACE_KEY);
    const idx = list.findIndex(w => w.id === sanitized.id);
    if (idx >= 0) {
      sanitized.createdAt = list[idx].createdAt || sanitized.createdAt;
      list[idx] = sanitized;
    } else {
      list.unshift(sanitized);
    }
    if (list.length > MAX_LOCAL_RECORDS) list = list.slice(0, MAX_LOCAL_RECORDS);
    safeSetStorage(SECURITY_WORKSPACE_KEY, list);
    try {
      localStorage.setItem(ACTIVE_SW_ID_KEY, sanitized.id);
    } catch (e) {}
    return sanitized;
  },

  deleteSecurityWorkspace(id) {
    if (!id) return false;
    let list = safeGetStorage(SECURITY_WORKSPACE_KEY);
    const next = list.filter(w => w.id !== id);
    if (next.length !== list.length) {
      safeSetStorage(SECURITY_WORKSPACE_KEY, next);
      try {
        if (localStorage.getItem(ACTIVE_SW_ID_KEY) === id) {
          localStorage.removeItem(ACTIVE_SW_ID_KEY);
        }
      } catch (e) {}
      return true;
    }
    return false;
  },

  getActiveSecurityWorkspaceId() {
    try {
      return localStorage.getItem(ACTIVE_SW_ID_KEY) || null;
    } catch (e) {
      return null;
    }
  },

  setActiveSecurityWorkspaceId(id) {
    try {
      if (id) localStorage.setItem(ACTIVE_SW_ID_KEY, id);
      else localStorage.removeItem(ACTIVE_SW_ID_KEY);
    } catch (e) {}
  }
};
