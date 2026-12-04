/**
 * MAHA AI - State Store & Session Management
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */

export const DYNAMIC_GREETINGS = [
  {
    heading: "What are we working on today?",
    subtitle: "From quick questions to ambitious projects, let's get started."
  },
  {
    heading: "What would you like to explore?",
    subtitle: "Ask anything. Explore ideas. Make things happen."
  },
  {
    heading: "Let's bring your ideas to life.",
    subtitle: "Your ideas, questions, and projects all start here."
  },
  {
    heading: "What can I help you figure out?",
    subtitle: "I'm here to help you think, create, learn, and solve problems."
  },
  {
    heading: "Ready to create something?",
    subtitle: "A little curiosity can lead to something great."
  },
  {
    heading: "Have a question? Let's dive in.",
    subtitle: "Think it through, build it, and make it happen."
  },
  {
    heading: "Let's make progress today.",
    subtitle: "From quick questions to ambitious projects, let's get started."
  },
  {
    heading: "What's on your mind?",
    subtitle: "Ask anything. Explore ideas. Make things happen."
  },
  {
    heading: "Start with an idea. We'll take it from there.",
    subtitle: "Think it through, build it, and make it happen."
  },
  {
    heading: "What would you like to build today?",
    subtitle: "Your ideas, questions, and projects all start here."
  },
  {
    heading: "Let's solve something interesting.",
    subtitle: "I'm here to help you think, create, learn, and solve problems."
  },
  {
    heading: "Where should we begin?",
    subtitle: "From quick questions to ambitious projects, let's get started."
  },
  {
    heading: "What would you like to accomplish?",
    subtitle: "Ask anything. Explore ideas. Make things happen."
  },
  {
    heading: "Have an idea? Let's explore it.",
    subtitle: "A little curiosity can lead to something great."
  },
  {
    heading: "Your next idea starts here.",
    subtitle: "Think it through, build it, and make it happen."
  }
];

let lastGreetingIndex = -1;

export function getRandomGreeting() {
  let nextIndex;
  if (DYNAMIC_GREETINGS.length === 1) {
    return DYNAMIC_GREETINGS[0];
  }
  do {
    nextIndex = Math.floor(Math.random() * DYNAMIC_GREETINGS.length);
  } while (nextIndex === lastGreetingIndex);
  lastGreetingIndex = nextIndex;
  return DYNAMIC_GREETINGS[nextIndex];
}

const memStorage = {};
function safeStorageGet(key, defaultVal = null) {
  try {
    if (typeof localStorage !== 'undefined') {
      const val = localStorage.getItem(key);
      return val !== null ? val : defaultVal;
    }
  } catch (e) {}
  return memStorage[key] !== undefined ? memStorage[key] : defaultVal;
}

function safeStorageSet(key, val) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, val);
      return;
    }
  } catch (e) {}
  memStorage[key] = val;
}

function safeJsonParse(val, defaultVal) {
  if (!val) return defaultVal;
  try {
    return JSON.parse(val);
  } catch (e) {
    return defaultVal;
  }
}

class Store {
  constructor() {
    const savedSessions = safeJsonParse(safeStorageGet('maha_chat_sessions'), null);
    const initialSessionId = 'session-' + Date.now();

    const emojiRegex = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27bf]|[\u2300-\u23ff]|[\u2b50]|[\u3030]|[\ufe0f]/g;
    let sessions = Array.isArray(savedSessions)
      ? savedSessions.filter(s => s && Array.isArray(s.messages) && s.messages.length > 0)
      : [];

    if (sessions.length === 0) {
      sessions = [
        {
          id: initialSessionId,
          title: 'New Chat',
          isDraft: true,
          ownerId: 'guest_local',
          createdAt: new Date().toLocaleDateString(),
          welcomeGreeting: getRandomGreeting(),
          messages: []
        }
      ];
    } else {
      sessions.forEach(sess => {
        if (!sess.welcomeGreeting) {
          sess.welcomeGreeting = getRandomGreeting();
        }
        if (!sess.ownerId) sess.ownerId = 'guest_local';
        sess.isDraft = false;
        if (sess.messages) {
          sess.messages.forEach(m => {
            if (m.text) {
              m.text = m.text.replace(emojiRegex, '').replace(/\s{2,}/g, ' ');
            }
          });
        }
      });
    }

    // Never read or persist raw API keys in LocalStorage
    const savedConn = safeJsonParse(safeStorageGet('maha_ai_connection'), {});
    if (savedConn && 'apiKey' in savedConn) {
      delete savedConn.apiKey;
      safeStorageSet('maha_ai_connection', JSON.stringify(savedConn));
    }

    this.state = {
      activeTab: safeStorageGet('maha_active_tab', 'home'),

      aiConnection: {
        isConnected: Boolean(savedConn.isConnected),
        statusLabel: savedConn.statusLabel || 'Checking...',
        statusError: savedConn.statusError || null,
        providerId: 'gemini',
        providerName: 'Google Gemini',
        selectedModel: savedConn.selectedModel || 'gemini-flash-lite-latest',
        availableModels: savedConn.availableModels || [
          'gemini-flash-lite-latest',
          'gemini-3.8-flash',
          'gemini-3.7-flash',
          'gemini-3.5-flash',
          'gemini-flash-latest'
        ],
        supportsVision: true,
        supportsStreaming: true,
        lastValidated: savedConn.lastValidated || null
      },

      onboardingDismissed: safeStorageGet('maha_api_onboarding_dismissed', 'false') === 'true',

      // Multi-Session Chat Management
      currentSessionId: sessions[0]?.id || initialSessionId,
      searchQuery: '',
      chatSessions: sessions,

      // Pending attachments for the unified input
      pendingAttachments: [],

      // Voice recognition state
      voiceState: {
        isListening: false,
        transcript: '',
        error: null
      },

      // Floating Developer Badge State
      isBadgeDismissed: safeStorageGet('maha_dev_badge_dismissed', 'false') === 'true'
    };

    this.listeners = [];
  }

  getState() {
    return this.state;
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  setTab(tab) {
    if (['workflow', 'security', 'mission', 'studio'].includes(tab)) {
      tab = 'workspace';
    }
    const allowed = ['home', 'maha', 'workspace'];
    if (!allowed.includes(tab)) {
      tab = 'home';
    }
    this.state.activeTab = tab;
    safeStorageSet('maha_active_tab', tab);
    this.notify();
  }

  dismissOnboarding() {
    this.state.onboardingDismissed = true;
    safeStorageSet('maha_api_onboarding_dismissed', 'true');
    this.notify();
  }

  setAiConnection(connData) {
    const clean = { ...connData };
    delete clean.apiKey; // Security: never persist API keys in LocalStorage
    this.state.aiConnection = {
      ...this.state.aiConnection,
      ...clean
    };
    safeStorageSet('maha_ai_connection', JSON.stringify(this.state.aiConnection));
    this.notify();
  }

  _persistSessions() {
    // Empty Chat Handling: never persist empty draft conversations to LocalStorage
    const nonEmpty = this.state.chatSessions.filter(s => s && Array.isArray(s.messages) && s.messages.length > 0);
    safeStorageSet('maha_chat_sessions', JSON.stringify(nonEmpty));
  }

  getCurrentSession() {
    const sess = this.state.chatSessions.find(s => s.id === this.state.currentSessionId);
    return sess || this.state.chatSessions[0];
  }

  setCurrentSession(sessionId) {
    // Discard empty draft if leaving it for another existing session
    const current = this.getCurrentSession();
    if (current && current.id !== sessionId && current.isDraft && (!current.messages || current.messages.length === 0)) {
      this.state.chatSessions = this.state.chatSessions.filter(s => s.id !== current.id);
    }
    this.state.currentSessionId = sessionId;
    this.notify();
  }

  createNewSession(title = 'New Chat') {
    const current = this.getCurrentSession();
    // If already on an empty draft, reuse it instead of duplicating
    if (current && current.isDraft && (!current.messages || current.messages.length === 0)) {
      return current.id;
    }
    const newId = 'session-' + Date.now();
    const newSession = {
      id: newId,
      title: title,
      isDraft: true,
      ownerId: 'guest_local',
      createdAt: new Date().toLocaleDateString(),
      welcomeGreeting: getRandomGreeting(),
      messages: []
    };
    this.state.chatSessions.unshift(newSession);
    this.state.currentSessionId = newId;
    this.notify();
    return newId;
  }

  renameSession(sessionId, newTitle) {
    if (!sessionId || !newTitle) return;
    const sess = this.state.chatSessions.find(s => s.id === sessionId);
    if (sess) {
      sess.title = String(newTitle).trim().slice(0, 48);
      this._persistSessions();
      this.notify();
    }
  }

  deleteSession(sessionId) {
    this.state.chatSessions = this.state.chatSessions.filter(s => s.id !== sessionId);
    if (this.state.chatSessions.length === 0) {
      const freshId = 'session-' + Date.now();
      this.state.chatSessions.push({
        id: freshId,
        title: 'New Chat',
        isDraft: true,
        ownerId: 'guest_local',
        createdAt: new Date().toLocaleDateString(),
        welcomeGreeting: getRandomGreeting(),
        messages: []
      });
    }
    if (!this.state.chatSessions.some(s => s.id === this.state.currentSessionId)) {
      this.state.currentSessionId = this.state.chatSessions[0].id;
    }
    this._persistSessions();
    this.notify();
  }

  addMessageToCurrent(message, shouldNotify = true) {
    const sess = this.getCurrentSession();
    sess.messages.push(message);

    // Promote draft to saved conversation upon first meaningful user message
    if (message.role === 'user') {
      sess.isDraft = false;
      if (sess.messages.filter(m => m.role === 'user').length === 1 && (sess.title === 'New Chat' || sess.title === 'New Consultation')) {
        const cleanTxt = (message.text || '').trim();
        sess.title = cleanTxt ? (cleanTxt.slice(0, 36) + (cleanTxt.length > 36 ? '...' : '')) : 'Voice Inquiry';
      }
    }

    this._persistSessions();
    if (shouldNotify) {
      this.notify();
    }
  }

  saveSessions() {
    this._persistSessions();
    this.notify();
  }

  removeLastMessageFromCurrent() {
    const sess = this.getCurrentSession();
    if (sess && sess.messages.length > 0) {
      sess.messages.pop();
      this.saveSessions();
    }
  }

  addPendingAttachment(att) {
    if (att.size && att.size > 5 * 1024 * 1024) {
      throw new Error(`File "${att.name}" exceeds the 5MB size limit.`);
    }
    this.state.pendingAttachments.push(att);
    this.notify();
  }

  removePendingAttachment(index) {
    this.state.pendingAttachments.splice(index, 1);
    this.notify();
  }

  clearPendingAttachments() {
    this.state.pendingAttachments = [];
    this.notify();
  }

  setVoiceState(voiceState) {
    this.state.voiceState = { ...this.state.voiceState, ...voiceState };
    this.notify();
  }

  setSearchQuery(q) {
    this.state.searchQuery = q;
    this.notify();
  }

  dismissBadge() {
    this.state.isBadgeDismissed = true;
    safeStorageSet('maha_dev_badge_dismissed', 'true');
    this.notify();
  }
}

export const store = new Store();
