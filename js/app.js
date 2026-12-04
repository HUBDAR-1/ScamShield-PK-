import { renderSecurityLabView } from './components/securityLabView.js';
import { renderMissionModeView } from './components/missionModeView.js';
import { renderCreationStudioView } from './components/creationStudioView.js';
import { renderWorkflowView } from './components/workflowView.js';
import { renderSecurityWorkspaceView } from './components/securityWorkspaceView.js';
import { securityService } from './services/securityInvestigationService.js';
import { historyStorageService } from './services/historyStorageService.js';
import { workspaceService } from './services/workspaceService.js';
import { creationStudioService, STUDIO_CATEGORIES } from './services/creationStudioService.js';
import { missionOrchestrator } from './services/missionOrchestratorService.js';
import { workflowService } from './services/workflowService.js';
import { securityWorkspaceService } from './services/securityWorkspaceService.js';
import { visualEffectsService } from './services/visualEffectsService.js';
import { voiceRecorder } from './services/voiceRecorderService.js';
/**
 * MAHA AI - Master Application Coordinator & Event Handler
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */
import { store } from './store.js';
import { icon } from './icons.js';
import { renderHeader } from './components/header.js';
import { renderHomeView } from './components/homeView.js';
import { renderMahaChatView, renderMessageBubble } from './components/mahaChatView.js';
import { renderFloatingControls } from './components/floatingControls.js';
import { renderSettingsModal } from './components/settingsModal.js';
import {
  streamChatCompletion,
  checkBackendGeminiStatus,
  saveBackendGeminiKey,
  generateSmartChatTitle
} from './services/aiProviderService.js';
import { formatStreamingMarkdown } from './services/markdownService.js';

class App {
  constructor() {
    this.chatState = {
      isGenerating: false,
      state: 'idle', // 'idle' | 'thinking' | 'generating' | 'completed' | 'stopped' | 'error'
      abortController: null,
      currentLiveBubble: null,
      accumulatedText: '',
      currentTime: '',
      thinkingTimer: null
    };
    this.modalState = {
      activeModal: null
    };
    this.labState = {
      isAnalyzing: false,
      selectedType: 'sms',
      inputText: '',
      screenshot: null,
      currentRecord: null,
      searchQuery: '',
      verdictFilter: 'all'
    };
    this.missionState = {
      isExecuting: false,
      activeSubtab: 'active',
      goalText: '',
      currentPlan: null,
      planPreview: null,
      requiresInput: false,
      clarificationPrompt: '',
      searchQuery: '',
      statusFilter: 'all',
      activeMissionId: null,
      abortController: null,
      expandedTasks: {}
    };
    this.studioState = {
      activeSubtab: 'workbench',
      category: 'document',
      templateId: 'report',
      format: 'pdf',
      codeExt: '.py',
      sourceModule: 'Creation Studio',
      sourceRecordId: null,
      uploadedFileName: null,
      instruction: '',
      sourceText: '',
      runDeepResearch: false,
      filename: 'maha_deliverable',
      draft: null,
      isGenerating: false,
      isExporting: false,
      lastExport: null,
      errorMsg: '',
      capabilities: { pdf: true, docx: true, xlsx: true, csv: true, pptx: true, md: true, code: true },
      historySearch: '',
      historyFormat: 'all',
      editingHistoryId: null
    };
    this.workspaceState = {
      capability: 'assistant',
      inputText: '',
      isRunning: false,
      errorMsg: '',
      currentResearch: null,
      currentDocIntel: null
    };
    this.workflowState = {
      activeSubtab: 'active',
      currentWorkflow: null,
      draftObjective: '',
      inputType: 'sms',
      attachmentName: null,
      screenshot: null,
      attachmentText: ''
    };
    this.securityWorkspaceState = {
      currentWorkspace: securityWorkspaceService.loadOrCreateActiveWorkspace(),
      errorMsg: '',
      uploadProgress: ''
    };
    this.userIsScrolledUp = false;
    this.speechRecognition = null;
    this.initSpeechRecognition();
  }

  init() {
    store.subscribe(() => {
      if (!this.chatState.isGenerating) {
        this.render();
      }
    });

    creationStudioService.fetchCapabilities().then(caps => {
      this.studioState.capabilities = caps;
      if (store.getState().activeTab === 'studio') {
        this.render();
      }
    });

    this.verifyInitialGeminiStatus();

    this.render();
    visualEffectsService.initFlowingMesh();
    this.attachGlobalEvents();
    this.attachScrollListener();
  }

  async verifyInitialGeminiStatus() {
    if (this._statusCheckInFlight) return;
    this._statusCheckInFlight = true;
    store.setAiConnection({
      isConnected: false,
      statusLabel: 'Checking Connection...',
      statusError: ''
    });

    const delays = [0, 1000, 2000];
    let finalStatus = null;
    for (let i = 0; i < delays.length; i++) {
      if (delays[i] > 0) {
        await new Promise(r => setTimeout(r, delays[i]));
      }
      const status = await checkBackendGeminiStatus(true);
      finalStatus = status;
      if (status.isConnected || status.statusLabel === 'Gemini Not Configured') {
        break;
      }
      const isTransient = /timed out|abort|network|failed to fetch/i.test(status.error || '');
      if (!isTransient) break;
    }

    if (finalStatus) {
      const isTimeout = !finalStatus.isConnected && /timed out|abort/i.test(finalStatus.error || '');
      store.setAiConnection({
        isConnected: Boolean(finalStatus.isConnected),
        statusLabel: finalStatus.isConnected
          ? 'Gemini Connected'
          : (isTimeout ? 'Temporary Timeout' : (finalStatus.statusLabel || 'Connection Error')),
        statusError: finalStatus.error || '',
        lastValidated: new Date().toISOString()
      });
    }
    this._statusCheckInFlight = false;
  }

  render() {
    const state = store.getState();

    // 1. Header
    const headerRoot = document.getElementById('header-root');
    if (headerRoot) {
      headerRoot.innerHTML = renderHeader();
    }

    // 2. Main View
    const mainView = document.getElementById('main-view');
    if (mainView) {
      if (state.activeTab === 'maha') {
        document.body.classList.add('chat-active');
        mainView.innerHTML = renderMahaChatView(this.chatState);
        this.attachChatScrollListener();
        this.scrollChatToBottom(true);
      } else if (state.activeTab === 'security') {
        document.body.classList.remove('chat-active');
        mainView.innerHTML = renderSecurityLabView(this.labState);
      } else if (state.activeTab === 'mission') {
        document.body.classList.remove('chat-active');
        mainView.innerHTML = renderMissionModeView(this.missionState);
      } else if (state.activeTab === 'studio') {
        document.body.classList.remove('chat-active');
        mainView.innerHTML = renderCreationStudioView(this.studioState);
      } else if (state.activeTab === 'workspace') {
        document.body.classList.remove('chat-active');
        mainView.innerHTML = renderSecurityWorkspaceView(this.securityWorkspaceState);
        if (this.securityWorkspaceState.currentWorkspace?.steps?.report?.status === 'Completed') {
          requestAnimationFrame(() => {
            visualEffectsService.initStage4ThreeMesh(this.securityWorkspaceState.currentWorkspace);
          });
        }
      } else if (state.activeTab === 'workflow') {
        document.body.classList.remove('chat-active');
        mainView.innerHTML = renderWorkflowView(this.workflowState);
      } else {
        document.body.classList.remove('chat-active');
        mainView.innerHTML = renderHomeView(this.workspaceState);
      }
    }

    // 3. Floating Controls
    let floatingRoot = document.getElementById('floating-root');
    if (!floatingRoot) {
      floatingRoot = document.createElement('div');
      floatingRoot.id = 'floating-root';
      document.body.appendChild(floatingRoot);
    }
    floatingRoot.innerHTML = renderFloatingControls();

    // 4. Modals
    const modalRoot = document.getElementById('modal-root');
    if (modalRoot) {
      if (this.modalState.activeModal === 'settings') {
        modalRoot.innerHTML = renderSettingsModal(this.modalState);
      } else {
        modalRoot.innerHTML = '';
      }
    }
    visualEffectsService.observeReveals();
  }

  attachChatScrollListener() {
    const container = document.getElementById('chat-messages-container');
    if (!container || container._hasScrollListener) return;
    container._hasScrollListener = true;

    container.addEventListener('scroll', () => {
      const threshold = 100;
      const distFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
      this.userIsScrolledUp = distFromBottom > threshold;

      const jumpBtn = document.getElementById('chat-jump-latest-btn');
      if (jumpBtn) {
        jumpBtn.style.display = this.userIsScrolledUp ? 'flex' : 'none';
      }
    }, { passive: true });
  }

  scrollChatToBottom(force = false) {
    requestAnimationFrame(() => {
      const container = document.getElementById('chat-messages-container');
      if (!container) return;
      if (force || !this.userIsScrolledUp) {
        container.scrollTop = container.scrollHeight;
      }
    });
  }

  initSpeechRecognition() {
    // Isolated voice recorder handles audio input natively without full page remount
  }

  async startVoiceRecording() {
    const tray = document.getElementById('voice-recorder-tray');
    const input = document.getElementById('chat-user-input');
    const toolbar = document.getElementById('chat-unified-toolbar');
    const canvas = document.getElementById('voice-waveform-canvas');
    const timer = document.getElementById('voice-rec-timer');

    if (!tray || !input || !canvas) return;

    tray.style.display = 'flex';
    input.style.display = 'none';
    if (toolbar) toolbar.style.display = 'none';

    const ok = await voiceRecorder.startRecording(
      canvas,
      (timeStr) => {
        if (timer) timer.textContent = timeStr;
      },
      (err) => {
        alert('Microphone access denied or unavailable: ' + (err.message || err));
        this.cancelVoiceRecording();
      }
    );

    if (!ok) {
      this.cancelVoiceRecording();
    }
  }

  pauseVoiceRecording() {
    voiceRecorder.pauseRecording();
    const pauseBtn = document.getElementById('voice-pause-btn');
    const resumeBtn = document.getElementById('voice-resume-btn');
    const statusLabel = document.getElementById('voice-rec-status-label');
    if (pauseBtn) pauseBtn.style.display = 'none';
    if (resumeBtn) resumeBtn.style.display = 'inline-flex';
    if (statusLabel) statusLabel.textContent = 'PAUSED';
  }

  resumeVoiceRecording() {
    voiceRecorder.resumeRecording();
    const pauseBtn = document.getElementById('voice-pause-btn');
    const resumeBtn = document.getElementById('voice-resume-btn');
    const statusLabel = document.getElementById('voice-rec-status-label');
    if (pauseBtn) pauseBtn.style.display = 'inline-flex';
    if (resumeBtn) resumeBtn.style.display = 'none';
    if (statusLabel) statusLabel.textContent = 'REC';
  }

  cancelVoiceRecording() {
    voiceRecorder.cancelRecording();
    const tray = document.getElementById('voice-recorder-tray');
    const input = document.getElementById('chat-user-input');
    const toolbar = document.getElementById('chat-unified-toolbar');
    const timer = document.getElementById('voice-rec-timer');
    const pauseBtn = document.getElementById('voice-pause-btn');
    const resumeBtn = document.getElementById('voice-resume-btn');
    const statusLabel = document.getElementById('voice-rec-status-label');

    if (tray) tray.style.display = 'none';
    if (input) input.style.display = 'block';
    if (toolbar) toolbar.style.display = 'flex';
    if (timer) timer.textContent = '00:00';
    if (pauseBtn) pauseBtn.style.display = 'inline-flex';
    if (resumeBtn) resumeBtn.style.display = 'none';
    if (statusLabel) statusLabel.textContent = 'REC';
  }

  async sendVoiceRecording() {
    if (this.chatState.isGenerating) return;

    const audioData = await voiceRecorder.stopAndFinalize();
    const tray = document.getElementById('voice-recorder-tray');
    const input = document.getElementById('chat-user-input');
    const toolbar = document.getElementById('chat-unified-toolbar');

    if (tray) tray.style.display = 'none';
    if (input) input.style.display = 'block';
    if (toolbar) toolbar.style.display = 'flex';

    if (!audioData || !audioData.base64 || audioData.blob?.size === 0) {
      alert('Recorded audio was empty or unavailable. Please check microphone input and speak again.');
      return;
    }

    this.handleSendChatMessage('', false, audioData);
  }

  async processUploadedFiles(fileList) {
    for (const file of fileList) {
      if (file.size > 5 * 1024 * 1024) {
        alert(`File "${file.name}" exceeds the 5MB limit.`);
        continue;
      }

      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const base64 = e.target.result.split(',')[1];
          store.addPendingAttachment({
            name: file.name,
            size: file.size,
            type: file.type,
            base64: base64,
            thumbnail: e.target.result
          });
        };
        reader.readAsDataURL(file);
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          store.addPendingAttachment({
            name: file.name,
            size: file.size,
            type: file.type || 'text/plain',
            textContent: e.target.result,
            thumbnail: null
          });
        };
        reader.readAsText(file);
      }
    }
  }

  triggerNetworkPulse() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.body.classList.remove('net-pulse');
    void document.body.offsetWidth;
    document.body.classList.add('net-pulse');
    clearTimeout(this._netPulseTimer);
    this._netPulseTimer = setTimeout(() => {
      document.body.classList.remove('net-pulse');
    }, 460);
  }

  attachGlobalEvents() {
    // 1. Navigation Click
    document.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) {
        const tab = tabBtn.getAttribute('data-tab');
        this.triggerNetworkPulse();
        store.setTab(tab);
        if (tab !== 'maha') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      if (e.target.closest('#brand-home-btn')) {
        store.setTab('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (e.target.closest('#hero-start-chat-btn')) {
        store.setTab('maha');
        return;
      }

      // 2. Settings Modal
      if (e.target.closest('#open-ai-settings-btn')) {
        this.modalState.activeModal = 'settings';
        this.render();
        return;
      }

      if (e.target.closest('#close-settings-modal-btn') || e.target.closest('#close-settings-btn') || e.target.id === 'settings-modal-overlay') {
        this.modalState.activeModal = null;
        this.render();
        return;
      }

      if (e.target.closest('#dismiss-onboarding-btn')) {
        store.dismissOnboarding();
        this.render();
        return;
      }

      if (e.target.closest('#test-settings-api-btn')) {
        const btn = e.target.closest('#test-settings-api-btn');
        btn.disabled = true;
        btn.textContent = 'Testing...';
        checkBackendGeminiStatus(true).then(status => {
          store.setAiConnection({
            isConnected: status.isConnected,
            statusLabel: status.statusLabel,
            statusError: status.error || '',
            lastValidated: new Date().toISOString()
          });
          this.render();
        });
        return;
      }

      if (e.target.closest('#save-settings-api-btn')) {
        const keyInput = document.getElementById('settings-api-key-input');
        const newKey = keyInput ? keyInput.value.trim() : '';
        if (!newKey) {
          alert('Please enter your Google Gemini API key.');
          return;
        }
        const btn = e.target.closest('#save-settings-api-btn');
        btn.disabled = true;
        btn.textContent = 'Verifying & Saving...';
        saveBackendGeminiKey(newKey).then(res => {
          if (res.success) {
            store.setAiConnection({
              isConnected: true,
              statusLabel: 'Gemini Connected',
              statusError: '',
              lastValidated: new Date().toISOString()
            });
            store.dismissOnboarding();
            this.modalState.activeModal = null;
            this.render();
          } else {
            store.setAiConnection({
              isConnected: false,
              statusLabel: res.statusLabel || 'Connection Error',
              statusError: res.error || 'Validation failed.'
            });
            alert('API Validation Failed: ' + (res.error || 'Unknown error'));
            this.render();
          }
        });
        return;
      }

      // 3. Dropup Attachment Menu
      if (e.target.closest('#open-dropup-menu-btn')) {
        const menu = document.getElementById('attachment-dropup-menu');
        if (menu) menu.style.display = menu.style.display === 'none' ? 'flex' : 'none';
        return;
      }
      if (e.target.closest('#chat-open-dropup-btn')) {
        const menu = document.getElementById('chat-attachment-dropup-menu');
        if (menu) menu.style.display = menu.style.display === 'none' ? 'flex' : 'none';
        return;
      }
      if (!e.target.closest('#open-dropup-menu-btn') && !e.target.closest('#attachment-dropup-menu')) {
        const m = document.getElementById('attachment-dropup-menu');
        if (m) m.style.display = 'none';
      }
      if (!e.target.closest('#chat-open-dropup-btn') && !e.target.closest('#chat-attachment-dropup-menu')) {
        const m = document.getElementById('chat-attachment-dropup-menu');
        if (m) m.style.display = 'none';
      }

      // 4. File Trigger Buttons
      if (e.target.closest('#quick-image-btn') || e.target.closest('#menu-upload-images-btn')) {
        const input = document.getElementById('image-file-input');
        if (input) input.click();
        return;
      }
      if (e.target.closest('#chat-quick-image-btn') || e.target.closest('#chat-menu-upload-images-btn')) {
        const input = document.getElementById('chat-image-file-input');
        if (input) input.click();
        return;
      }
      if (e.target.closest('#menu-upload-docs-btn')) {
        const input = document.getElementById('universal-file-input');
        if (input) input.click();
        return;
      }
      if (e.target.closest('#chat-menu-upload-docs-btn')) {
        const input = document.getElementById('chat-universal-file-input');
        if (input) input.click();
        return;
      }

      // 5. Remove Attachment
      const removeBtn = e.target.closest('.attachment-remove-btn');
      if (removeBtn) {
        const idx = parseInt(removeBtn.getAttribute('data-removeidx'), 10);
        store.removePendingAttachment(idx);
        return;
      }

      // 6. WhatsApp-Style Voice Recorder Buttons
      if (e.target.closest('#chat-toggle-voice-btn') || e.target.closest('#toggle-voice-btn')) {
        this.startVoiceRecording();
        return;
      }
      if (e.target.closest('#voice-pause-btn')) {
        this.pauseVoiceRecording();
        return;
      }
      if (e.target.closest('#voice-resume-btn')) {
        this.resumeVoiceRecording();
        return;
      }
      if (e.target.closest('#voice-cancel-btn')) {
        this.cancelVoiceRecording();
        return;
      }
      if (e.target.closest('#voice-send-btn')) {
        this.sendVoiceRecording();
        return;
      }
      if (e.target.closest('#chat-retry-last-btn')) {
        const lastSub = this.chatState.lastSubmission;
        if (lastSub) {
          const liveRow = document.getElementById('maha-live-streaming-row');
          if (liveRow) liveRow.remove();
          this.handleSendChatMessage(lastSub.userText, true, lastSub.voiceAudio);
        }
        return;
      }

      // 6.1 Security Lab Category Tabs
      const secCatBtn = e.target.closest('.sec-cat-btn');
      if (secCatBtn) {
        this.labState.selectedType = secCatBtn.getAttribute('data-sectype') || 'sms';
        this.render();
        return;
      }

      // 6.2 Security Lab Clear Button
      if (e.target.closest('#sec-clear-input-btn')) {
        this.labState.inputText = '';
        this.labState.screenshot = null;
        this.render();
        return;
      }

      // 6.3 Security Lab Upload Trigger
      if (e.target.closest('#sec-upload-trigger-btn')) {
        const fileIn = document.getElementById('sec-file-upload-input');
        if (fileIn) fileIn.click();
        return;
      }
      if (e.target.closest('#sec-remove-file-btn')) {
        this.labState.screenshot = null;
        this.render();
        return;
      }

      // 6.4 Security Lab Run Analysis
      if (e.target.closest('#sec-run-analysis-btn')) {
        const txtArea = document.getElementById('sec-threat-input');
        const text = txtArea ? txtArea.value.trim() : (this.labState.inputText || '');
        if (!text && !this.labState.screenshot) {
          alert('Please enter suspicious text, a URL, or attach an image to investigate.');
          return;
        }
        this.labState.inputText = text;
        this.labState.isAnalyzing = true;
        this.render();

        securityService.analyzeThreat({
          text: text,
          type: this.labState.selectedType,
          screenshot: this.labState.screenshot
        }).then(record => {
          this.labState.isAnalyzing = false;
          this.labState.currentRecord = record;
          this.render();
        }).catch(err => {
          this.labState.isAnalyzing = false;
          alert('Analysis error: ' + (err.message || err));
          this.render();
        });
        return;
      }

      // 6.4b Security Lab Single Delete
      const delSecBtn = e.target.closest('[data-delsecinv]');
      if (delSecBtn) {
        e.stopPropagation();
        const invId = delSecBtn.getAttribute('data-delsecinv');
        if (confirm('Delete this investigation record from history?')) {
          securityService.deleteById(invId);
          if (this.labState.currentRecord && this.labState.currentRecord.id === invId) {
            this.labState.currentRecord = null;
          }
          this.render();
        }
        return;
      }

      // 6.4c Security Lab Clear All History
      if (e.target.closest('#sec-clear-all-history-btn')) {
        if (confirm('Are you sure you want to clear all security investigation records? This action cannot be undone.')) {
          securityService.clearAll();
          this.labState.currentRecord = null;
          this.render();
        }
        return;
      }

      // 6.4d Security Lab Clear Search
      if (e.target.closest('#sec-clear-search-btn')) {
        this.labState.searchQuery = '';
        this.render();
        return;
      }

      // 6.5 Security Lab Reopen Historical Dossier
      const histItem = e.target.closest('.sec-history-item');
      if (histItem && !e.target.closest('[data-delsecinv]')) {
        const invId = histItem.getAttribute('data-invid');
        const rec = securityService.getById(invId);
        if (rec) {
          this.labState.currentRecord = rec;
          this.labState.inputText = rec.inputContent;
          this.render();
        }
        return;
      }

      // 6.6 Mission Mode Subtabs
      const mSubtab = e.target.closest('[data-missionsubtab]');
      if (mSubtab) {
        this.missionState.activeSubtab = mSubtab.getAttribute('data-missionsubtab') || 'active';
        this.render();
        return;
      }

      // 6.6b Mission Clear Search
      if (e.target.closest('#mission-clear-search-btn')) {
        this.missionState.searchQuery = '';
        this.render();
        return;
      }

      // 6.6c Mission Stop Button
      if (e.target.closest('#mission-stop-btn')) {
        if (this.missionState.abortController) {
          this.missionState.abortController.abort();
        }
        if (this.missionState.currentPlan) {
          this.missionState.currentPlan.status = 'Stopped';
          this.missionState.currentPlan.summary = 'Mission execution stopped by user before completion.';
          historyStorageService.saveMission(this.missionState.currentPlan);
        }
        this.missionState.isExecuting = false;
        this.render();
        return;
      }

      // 6.6d Mission Clear All History
      if (e.target.closest('#mission-clear-all-btn')) {
        if (confirm('Are you sure you want to clear all mission history? This action cannot be undone.')) {
          historyStorageService.clearAllMissions();
          this.missionState.currentPlan = null;
          this.render();
        }
        return;
      }

      // 6.6e Mission Open Dossier
      const openMissionBtn = e.target.closest('[data-openmission]');
      if (openMissionBtn) {
        const id = openMissionBtn.getAttribute('data-openmission');
        const plan = historyStorageService.getMissionById(id);
        if (plan) {
          this.missionState.currentPlan = plan;
          this.missionState.goalText = plan.goal;
          this.missionState.activeSubtab = 'active';
          this.render();
        }
        return;
      }

      // 6.6f Mission Continue / Rerun
      const contMissionBtn = e.target.closest('[data-continuemission]');
      if (contMissionBtn) {
        const id = contMissionBtn.getAttribute('data-continuemission');
        const plan = historyStorageService.getMissionById(id);
        if (plan) {
          this.missionState.goalText = plan.goal;
          this.missionState.activeSubtab = 'active';
          this.handleMissionObjectiveSubmission(plan.goal);
        }
        return;
      }

      // 6.6g Mission Delete Single
      const delMissionBtn = e.target.closest('[data-delmission]');
      if (delMissionBtn) {
        const id = delMissionBtn.getAttribute('data-delmission');
        if (confirm('Delete this mission record from history?')) {
          historyStorageService.deleteMission(id);
          if (this.missionState.currentPlan && this.missionState.currentPlan.id === id) {
            this.missionState.currentPlan = null;
          }
          this.render();
        }
        return;
      }

      // 6.6 Security Lab Print / Copy / Creation Studio Export
      if (e.target.closest('#sec-print-report-btn')) {
        window.print();
        return;
      }
      if (e.target.closest('#sec-copy-report-btn')) {
        const rep = this.labState.currentRecord?.report;
        if (rep) {
          const reportSummary = `MAHA AI FORENSIC REPORT - ${this.labState.currentRecord.id}\nVerdict: ${rep.verdict}\nRisk Score: ${rep.riskScore}/100 (${rep.riskClassification})\nSummary: ${rep.executiveSummary}\nIndicators: ${(rep.threatIndicators || []).join(', ')}`;
          navigator.clipboard.writeText(reportSummary).then(() => alert('Forensic Dossier summary copied to clipboard!'));
        }
        return;
      }
      if (e.target.closest('#sec-export-studio-btn')) {
        if (this.labState.currentRecord) {
          this.openRecordInStudio('security', this.labState.currentRecord);
        }
        return;
      }

      // 6.7 Mission Mode Objective Submission
      if (e.target.closest('#mission-start-btn')) {
        const goalInput = document.getElementById('mission-goal-input');
        const goal = goalInput ? goalInput.value.trim() : '';
        this.handleMissionObjectiveSubmission(goal);
        return;
      }

      // 6.7b Mission Clarification Submission
      if (e.target.closest('#mission-submit-clarification-btn')) {
        const clarInp = document.getElementById('mission-clarification-input');
        const text = clarInp ? clarInp.value.trim() : '';
        if (!text) {
          alert('Please provide the details or message text.');
          return;
        }
        this.handleMissionObjectiveSubmission(text);
        return;
      }
      if (e.target.closest('#mission-cancel-clarification-btn')) {
        this.missionState.requiresInput = false;
        this.render();
        return;
      }

      // 6.7c Approve & Execute Plan Preview
      if (e.target.closest('#mission-approve-plan-btn')) {
        this.startOrchestratedMission(this.missionState.planPreview);
        return;
      }
      if (e.target.closest('#mission-edit-plan-btn')) {
        this.missionState.planPreview = null;
        this.render();
        return;
      }

      // 6.7d Toggle Raw Tool Output Accordion
      const toggleOutBtn = e.target.closest('[data-toggleoutput]');
      if (toggleOutBtn) {
        const taskId = toggleOutBtn.getAttribute('data-toggleoutput');
        this.missionState.expandedTasks = this.missionState.expandedTasks || {};
        this.missionState.expandedTasks[taskId] = !this.missionState.expandedTasks[taskId];
        this.render();
        return;
      }

      // 6.8 Mission Copy Deliverable Report & Export to Studio
      if (e.target.closest('#mission-copy-report-btn')) {
        const plan = this.missionState.currentPlan;
        if (plan) {
          const deliverableText = this.buildMissionDeliverableText(plan);
          navigator.clipboard.writeText(deliverableText).then(() => {
            alert('Complete Mission Deliverable Report copied to clipboard!');
          });
        }
        return;
      }
      if (e.target.closest('#mission-export-studio-btn')) {
        if (this.missionState.currentPlan) {
          this.openRecordInStudio('mission', this.missionState.currentPlan);
        }
        return;
      }

      // 6.9 Mission Reset
      if (e.target.closest('#mission-reset-btn')) {
        this.missionState.currentPlan = null;
        this.missionState.planPreview = null;
        this.missionState.requiresInput = false;
        this.missionState.isExecuting = false;
        this.render();
        return;
      }

      // 6.10 Creation Studio Interactions
      const studioSub = e.target.closest('[data-studiosubtab]');
      if (studioSub) {
        this.syncStudioDraftInputs();
        this.studioState.activeSubtab = studioSub.getAttribute('data-studiosubtab') || 'workbench';
        this.render();
        return;
      }

      const studioCat = e.target.closest('[data-studiocat]');
      if (studioCat) {
        this.syncStudioDraftInputs();
        const cid = studioCat.getAttribute('data-studiocat');
        const catObj = STUDIO_CATEGORIES.find(c => c.id === cid);
        if (catObj) {
          this.studioState.category = cid;
          this.studioState.templateId = catObj.templates[0].id;
          this.studioState.format = catObj.formats[0];
          this.studioState.lastExport = null;
          this.render();
        }
        return;
      }

      const studioFmt = e.target.closest('[data-studioformat]');
      if (studioFmt) {
        this.syncStudioDraftInputs();
        const fmt = studioFmt.getAttribute('data-studioformat');
        if (fmt) {
          this.studioState.format = fmt;
          this.studioState.lastExport = null;
          this.render();
        }
        return;
      }

      if (e.target.closest('#studio-upload-src-btn')) {
        const inp = document.getElementById('studio-source-file-input');
        if (inp) inp.click();
        return;
      }

      if (e.target.closest('#studio-load-sec-btn')) {
        this.syncStudioDraftInputs();
        const sel = document.getElementById('studio-import-sec-select');
        const id = sel ? sel.value : '';
        const rec = id ? securityService.getById(id) : null;
        if (!rec) { alert('Please select a Security Lab investigation record.'); return; }
        this.loadSourceIntoStudio('security', rec);
        return;
      }

      if (e.target.closest('#studio-load-msn-btn')) {
        this.syncStudioDraftInputs();
        const sel = document.getElementById('studio-import-msn-select');
        const id = sel ? sel.value : '';
        const plan = id ? historyStorageService.getMissionById(id) : null;
        if (!plan) { alert('Please select a Mission Mode record.'); return; }
        this.loadSourceIntoStudio('mission', plan);
        return;
      }

      if (e.target.closest('#studio-load-chat-btn')) {
        this.syncStudioDraftInputs();
        const sel = document.getElementById('studio-import-chat-select');
        const id = sel ? sel.value : '';
        const sess = (store.getState().chatSessions || []).find(s => s.id === id);
        if (!sess) { alert('Please select an Assistant chat session.'); return; }
        this.loadSourceIntoStudio('chat', sess);
        return;
      }

      if (e.target.closest('#studio-load-res-btn')) {
        this.syncStudioDraftInputs();
        const sel = document.getElementById('studio-import-res-select');
        const id = sel ? sel.value : '';
        const resRec = id ? historyStorageService.getResearchById(id) : null;
        if (!resRec) { alert('Please select a Deep Research record.'); return; }
        this.loadSourceIntoStudio('research', resRec);
        return;
      }

      if (e.target.closest('#studio-load-doc-btn')) {
        this.syncStudioDraftInputs();
        const sel = document.getElementById('studio-import-doc-select');
        const id = sel ? sel.value : '';
        const docRec = id ? historyStorageService.getDocIntelById(id) : null;
        if (!docRec) { alert('Please select a Document Intelligence record.'); return; }
        this.loadSourceIntoStudio('doc_intel', docRec);
        return;
      }

      if (e.target.closest('#studio-quick-convert-btn')) {
        this.syncStudioDraftInputs();
        this.handleStudioQuickConvert();
        return;
      }

      if (e.target.closest('#studio-generate-btn')) {
        this.syncStudioDraftInputs();
        this.handleStudioGenerate();
        return;
      }

      if (e.target.closest('#studio-export-btn')) {
        this.syncStudioDraftInputs();
        this.handleStudioExport();
        return;
      }

      if (e.target.closest('#studio-add-section-btn') && this.studioState.draft) {
        this.syncStudioDraftInputs();
        this.studioState.draft.sections = this.studioState.draft.sections || [];
        this.studioState.draft.sections.push({ heading: 'New Section', level: 1, paragraphs: [''], bullets: [] });
        this.render();
        return;
      }

      const delSecIdxBtn = e.target.closest('[data-delsection]');
      if (delSecIdxBtn && this.studioState.draft) {
        this.syncStudioDraftInputs();
        const idx = parseInt(delSecIdxBtn.getAttribute('data-delsection'), 10);
        this.studioState.draft.sections.splice(idx, 1);
        this.render();
        return;
      }

      if (e.target.closest('#studio-add-row-btn') && this.studioState.draft) {
        this.syncStudioDraftInputs();
        const sp = this.studioState.draft.spreadsheet = this.studioState.draft.spreadsheet || { sheetName: 'Primary Data', columns: ['Item', 'Value'], rows: [] };
        sp.rows = sp.rows || [];
        sp.rows.push(new Array((sp.columns || ['Item', 'Value']).length).fill(''));
        this.render();
        return;
      }

      const delRowIdxBtn = e.target.closest('[data-delrow]');
      if (delRowIdxBtn && this.studioState.draft?.spreadsheet?.rows) {
        this.syncStudioDraftInputs();
        const idx = parseInt(delRowIdxBtn.getAttribute('data-delrow'), 10);
        this.studioState.draft.spreadsheet.rows.splice(idx, 1);
        this.render();
        return;
      }

      if (e.target.closest('#studio-add-slide-btn') && this.studioState.draft) {
        this.syncStudioDraftInputs();
        this.studioState.draft.slides = this.studioState.draft.slides || [];
        this.studioState.draft.slides.push({ title: 'New Slide', bullets: ['Key point 1'], notes: 'Speaker talking points.' });
        this.render();
        return;
      }

      const delSlideIdxBtn = e.target.closest('[data-delslide]');
      if (delSlideIdxBtn && this.studioState.draft?.slides) {
        this.syncStudioDraftInputs();
        const idx = parseInt(delSlideIdxBtn.getAttribute('data-delslide'), 10);
        this.studioState.draft.slides.splice(idx, 1);
        this.render();
        return;
      }

      const dlStudioBtn = e.target.closest('[data-downloadstudio]');
      if (dlStudioBtn) {
        const id = dlStudioBtn.getAttribute('data-downloadstudio');
        const rec = historyStorageService.getDeliverableById(id);
        if (rec) {
          creationStudioService.downloadSavedDeliverable(rec).catch(err => alert('Download failed: ' + err.message));
        }
        return;
      }

      const openStudioBtn = e.target.closest('[data-openstudio]');
      if (openStudioBtn) {
        const id = openStudioBtn.getAttribute('data-openstudio');
        const rec = historyStorageService.getDeliverableById(id);
        if (rec && rec.structuredContent) {
          this.studioState.draft = JSON.parse(JSON.stringify(rec.structuredContent));
          this.studioState.category = rec.category || 'document';
          this.studioState.templateId = rec.templateId || 'report';
          this.studioState.format = rec.fileType || 'pdf';
          this.studioState.filename = rec.fileName;
          this.studioState.sourceModule = rec.sourceModule || 'Creation Studio';
          this.studioState.sourceRecordId = rec.sourceRecordId || null;
          this.studioState.editingHistoryId = rec.id;
          this.studioState.activeSubtab = 'workbench';
          this.studioState.lastExport = null;
          this.studioState.errorMsg = '';
          this.render();
        } else {
          alert('Structured source draft unavailable for editing.');
        }
        return;
      }

      const delStudioBtn = e.target.closest('[data-delstudio]');
      if (delStudioBtn) {
        const id = delStudioBtn.getAttribute('data-delstudio');
        if (confirm('Delete this exported deliverable from Creation Studio history?')) {
          creationStudioService.deleteDeliverable(id);
          this.render();
        }
        return;
      }

      if (e.target.closest('#studio-clear-history-btn')) {
        if (confirm('Clear all saved deliverables in Creation Studio history?')) {
          creationStudioService.clearHistory();
          this.render();
        }
        return;
      }

      // 6.11 Unified Workspace Capability Switch & Cross-Module Handoffs
      const wsCapBtn = e.target.closest('[data-wscap]');
      if (wsCapBtn) {
        const cap = wsCapBtn.getAttribute('data-wscap');
        const inp = document.getElementById('home-unified-input');
        if (inp) this.workspaceState.inputText = inp.value;
        this.workspaceState.capability = cap || 'assistant';
        this.workspaceState.errorMsg = '';
        store.setTab('home');
        return;
      }

      const wsQuickResearch = e.target.closest('[data-wsresearch]');
      if (wsQuickResearch) {
        const q = wsQuickResearch.getAttribute('data-wsresearch');
        this.workspaceState.capability = 'research';
        this.workspaceState.inputText = q;
        this.handleWorkspaceCommand(q);
        return;
      }

      const wsOpenMission = e.target.closest('[data-wsopenmission]');
      if (wsOpenMission) {
        const id = wsOpenMission.getAttribute('data-wsopenmission');
        const plan = historyStorageService.getMissionById(id);
        if (plan) {
          this.missionState.currentPlan = plan;
          this.missionState.goalText = plan.goal;
          this.missionState.activeSubtab = 'active';
          store.setTab('mission');
        }
        return;
      }

      const wsOpenSec = e.target.closest('[data-wsopensec]');
      if (wsOpenSec) {
        const id = wsOpenSec.getAttribute('data-wsopensec');
        const rec = securityService.getById(id);
        if (rec) {
          this.labState.currentRecord = rec;
          this.labState.inputText = rec.inputContent;
          store.setTab('security');
        }
        return;
      }

      const wsExpMission = e.target.closest('[data-wsexportmission]');
      if (wsExpMission) {
        const id = wsExpMission.getAttribute('data-wsexportmission');
        const plan = historyStorageService.getMissionById(id);
        if (plan) this.openRecordInStudio('mission', plan);
        return;
      }

      const wsExpSec = e.target.closest('[data-wsexportsec]');
      if (wsExpSec) {
        const id = wsExpSec.getAttribute('data-wsexportsec');
        const rec = securityService.getById(id);
        if (rec) this.openRecordInStudio('security', rec, null, 'pdf');
        return;
      }

      const wsExpResearch = e.target.closest('[data-wsexportresearch]');
      if (wsExpResearch) {
        const id = wsExpResearch.getAttribute('data-wsexportresearch');
        const targetFmt = wsExpResearch.getAttribute('data-targetfmt') || 'pptx';
        const resRec = historyStorageService.getResearchById(id);
        if (resRec) this.openRecordInStudio('research', resRec, null, targetFmt);
        return;
      }

      const wsExpDoc = e.target.closest('[data-wsexportdoc]');
      if (wsExpDoc) {
        const id = wsExpDoc.getAttribute('data-wsexportdoc');
        const targetFmt = wsExpDoc.getAttribute('data-targetfmt') || 'pdf';
        const docRec = historyStorageService.getDocIntelById(id);
        if (docRec) this.openRecordInStudio('doc_intel', docRec, null, targetFmt);
        return;
      }

      const wsScanDoc = e.target.closest('[data-wsscandoc]');
      if (wsScanDoc) {
        const id = wsScanDoc.getAttribute('data-wsscandoc');
        const docRec = historyStorageService.getDocIntelById(id);
        if (docRec) {
          this.labState.inputText = docRec.rawExcerpt || docRec.executiveSummary || '';
          store.setTab('security');
        }
        return;
      }

      // 7. Prompt Chip Click
      const promptBtn = e.target.closest('[data-prompt]');
      if (promptBtn) {
        const prompt = promptBtn.getAttribute('data-prompt');
        store.setTab('maha');
        setTimeout(() => {
          this.handleSendChatMessage(prompt);
        }, 120);
        return;
      }

      // 8. Unified Workspace Send Button
      if (e.target.closest('#home-send-btn')) {
        const input = document.getElementById('home-unified-input');
        const text = input ? input.value.trim() : '';
        if (text || store.getState().pendingAttachments.length > 0) {
          this.handleWorkspaceCommand(text);
        }
        return;
      }

      // 9. Chat Send Button
      if (e.target.closest('#chat-send-btn')) {
        if (this.chatState.isGenerating) return;
        const input = document.getElementById('chat-user-input');
        const text = input ? input.value.trim() : '';
        if (input) {
          input.value = '';
          input.style.height = 'auto';
        }
        this.handleSendChatMessage(text);
        return;
      }

      // 10. Stop Generation Button
      if (e.target.closest('#stop-generation-btn')) {
        if (this.chatState.thinkingTimer) {
          clearTimeout(this.chatState.thinkingTimer);
          this.chatState.thinkingTimer = null;
        }
        if (this.chatState.abortController) {
          this.chatState.abortController.abort();
        }
        this.finishStreaming(
          this.chatState.currentLiveBubble,
          this.chatState.accumulatedText,
          this.chatState.currentTime,
          true
        );
        return;
      }

      // 11. Chat Sidebar New Chat
      if (e.target.closest('#sidebar-new-chat-btn')) {
        store.createNewSession();
        this.render();
        return;
      }

      // 12. Chat Session Switch
      const sessionItem = e.target.closest('[data-sessionid]');
      if (sessionItem && !e.target.closest('[data-delsession]')) {
        const id = sessionItem.getAttribute('data-sessionid');
        store.setCurrentSession(id);
        this.render();
        return;
      }

      // 13. Delete Session
      const delBtn = e.target.closest('[data-delsession]');
      if (delBtn) {
        const id = delBtn.getAttribute('data-delsession');
        store.deleteSession(id);
        this.render();
        return;
      }

      // 14. Message Copy Button
      const copyBtn = e.target.closest('.copy-msg-btn');
      if (copyBtn) {
        const raw = copyBtn.getAttribute('data-msgtext');
        const text = decodeURIComponent(raw || '');
        navigator.clipboard.writeText(text).then(() => {
          copyBtn.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            <span>Copied!</span>
          `;
          setTimeout(() => {
            copyBtn.innerHTML = `${icon('copy', 'icon', 12)} <span>Copy</span>`;
          }, 2000);
        });
        return;
      }

      // 15. Copy Code Button inside Code Blocks
      const copyCodeBtn = e.target.closest('.copy-code-btn');
      if (copyCodeBtn) {
        const encoded = copyCodeBtn.getAttribute('data-code') || '';
        const code = decodeURIComponent(encoded);
        navigator.clipboard.writeText(code).then(() => {
          copyCodeBtn.classList.add('copied');
          copyCodeBtn.innerHTML = `
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            <span>Copied!</span>
          `;
          setTimeout(() => {
            copyCodeBtn.classList.remove('copied');
            copyCodeBtn.innerHTML = `
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
              <span>Copy code</span>
            `;
          }, 2000);
        });
        return;
      }

      // 16. Regenerate Button
      const regenBtn = e.target.closest('.regen-msg-btn');
      if (regenBtn) {
        if (this.chatState.isGenerating) return;
        const currentSession = store.getCurrentSession();
        const messages = currentSession ? currentSession.messages : [];
        let lastUserMsg = null;
        for (let i = messages.length - 1; i >= 0; i--) {
          if (messages[i].role === 'user') {
            lastUserMsg = messages[i];
            break;
          }
        }
        if (!lastUserMsg) return;

        store.removeLastMessageFromCurrent();
        this.render();

        this.handleSendChatMessage(lastUserMsg.text, true, lastUserMsg.audio);
        return;
      }

      // 16.5 Export Chat Response to Creation Studio
      const exportStudioMsgBtn = e.target.closest('.export-studio-msg-btn');
      if (exportStudioMsgBtn) {
        const idx = parseInt(exportStudioMsgBtn.getAttribute('data-msgidx'), 10);
        const sess = store.getCurrentSession();
        if (sess) {
          this.openRecordInStudio('chat', sess, isNaN(idx) ? null : idx);
        }
        return;
      }

      // 16.6 Escalate Chat Message to Mission Mode
      const escalateMissionBtn = e.target.closest('.escalate-mission-msg-btn');
      if (escalateMissionBtn) {
        const idx = parseInt(escalateMissionBtn.getAttribute('data-msgidx'), 10);
        const sess = store.getCurrentSession();
        const msg = sess && sess.messages && sess.messages[idx];
        const goalSeed = msg ? (msg.text || '').slice(0, 600) : '';
        store.setTab('mission');
        if (goalSeed) {
          this.handleMissionObjectiveSubmission(goalSeed);
        }
        return;
      }

      // 17. Jump to Latest Button
      if (e.target.closest('#chat-jump-latest-btn')) {
        this.userIsScrolledUp = false;
        this.scrollChatToBottom(true);
        const jumpBtn = document.getElementById('chat-jump-latest-btn');
        if (jumpBtn) jumpBtn.style.display = 'none';
        return;
      }

      // 18. Floating Developer Badge Controls
      if (e.target.closest('#dismiss-dev-badge-btn')) {
        store.dismissBadge();
        return;
      }
      if (e.target.closest('#dev-badge-click-target')) {
        store.setTab('home');
        setTimeout(() => {
          const el = document.getElementById('about-developer-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 120);
        return;
      }

      // 19. Scroll-to-Top Button
      if (e.target.closest('#scroll-top-btn')) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // 20. MAHA Intelligent Workflow Handlers
      const wflSubtab = e.target.closest('[data-wflsubtab]');
      if (wflSubtab) {
        this.triggerNetworkPulse();
        this.workflowState.activeSubtab = wflSubtab.getAttribute('data-wflsubtab');
        this.render();
        return;
      }

      if (e.target.closest('#wfl-new-btn')) {
        this.workflowState.currentWorkflow = null;
        this.workflowState.draftObjective = '';
        this.workflowState.attachmentName = null;
        this.workflowState.screenshot = null;
        this.workflowState.attachmentText = '';
        this.workflowState.activeSubtab = 'active';
        this.render();
        return;
      }

      if (e.target.closest('#wfl-upload-btn')) {
        const inp = document.getElementById('wfl-file-input');
        if (inp) inp.click();
        return;
      }

      if (e.target.closest('#wfl-launch-btn') || e.target.closest('#wfl-launch-skip-s1-btn')) {
        const skipS1 = !!e.target.closest('#wfl-launch-skip-s1-btn');
        const objEl = document.getElementById('wfl-objective-input');
        const typeEl = document.getElementById('wfl-type-select');
        const text = objEl ? objEl.value.trim() : (this.workflowState.draftObjective || '').trim();
        if (!text && !this.workflowState.screenshot && !this.workflowState.attachmentText) {
          alert('Please enter an objective, suspicious message, URL, or attach a file.');
          return;
        }
        this.triggerNetworkPulse();
        const wf = workflowService.createWorkflow({
          objective: text || `Analyze ${this.workflowState.attachmentName || 'uploaded file'}`,
          inputText: text,
          inputType: typeEl ? typeEl.value : (this.workflowState.inputType || 'sms'),
          screenshot: this.workflowState.screenshot,
          attachmentText: this.workflowState.attachmentText
        });
        this.workflowState.currentWorkflow = wf;
        this.render();

        if (skipS1) {
          workflowService.skipStage1Security(wf, () => this.render());
        } else {
          workflowService.runStage1Security(wf, {
            screenshot: this.workflowState.screenshot,
            onUpdate: () => this.render()
          });
        }
        return;
      }

      if (e.target.closest('#wfl-run-s1-btn') && this.workflowState.currentWorkflow) {
        this.triggerNetworkPulse();
        workflowService.runStage1Security(this.workflowState.currentWorkflow, {
          screenshot: this.workflowState.screenshot,
          onUpdate: () => this.render()
        });
        return;
      }

      if (e.target.closest('#wfl-skip-s1-btn') && this.workflowState.currentWorkflow) {
        this.triggerNetworkPulse();
        workflowService.skipStage1Security(this.workflowState.currentWorkflow, () => this.render());
        return;
      }

      if ((e.target.closest('#wfl-continue-s2-btn') || e.target.closest('#wfl-run-s2-btn')) && this.workflowState.currentWorkflow) {
        this.triggerNetworkPulse();
        workflowService.runStage2Mission(this.workflowState.currentWorkflow, {
          onUpdate: () => this.render()
        });
        return;
      }

      if (e.target.closest('#wfl-skip-s2-btn') && this.workflowState.currentWorkflow) {
        this.triggerNetworkPulse();
        workflowService.skipStage2Mission(this.workflowState.currentWorkflow, () => this.render());
        return;
      }

      if (e.target.closest('#wfl-continue-s3-btn') && this.workflowState.currentWorkflow) {
        this.triggerNetworkPulse();
        const wf = this.workflowState.currentWorkflow;
        if (wf.stages.creation.status === 'Pending') {
          workflowService.runStage3Creation(wf, {
            format: 'pdf',
            onUpdate: () => this.render()
          });
        } else {
          this.render();
        }
        return;
      }

      if (e.target.closest('#wfl-run-s3-btn') && this.workflowState.currentWorkflow) {
        this.triggerNetworkPulse();
        const fmtEl = document.getElementById('wfl-export-format-select');
        const fnameEl = document.getElementById('wfl-export-filename-input');
        workflowService.runStage3Creation(this.workflowState.currentWorkflow, {
          format: fmtEl ? fmtEl.value : 'pdf',
          filename: fnameEl ? fnameEl.value.trim() : '',
          onUpdate: () => this.render()
        });
        return;
      }

      if (e.target.closest('#wfl-skip-s3-btn') && this.workflowState.currentWorkflow) {
        this.triggerNetworkPulse();
        workflowService.skipStage3Creation(this.workflowState.currentWorkflow, () => this.render());
        return;
      }

      const openWfBtn = e.target.closest('[data-openworkflow]');
      if (openWfBtn) {
        const wfId = openWfBtn.getAttribute('data-openworkflow');
        const found = historyStorageService.getWorkflowById(wfId);
        if (found) {
          this.workflowState.currentWorkflow = found;
          this.workflowState.activeSubtab = 'active';
          this.render();
        }
        return;
      }

      const delWfBtn = e.target.closest('[data-delworkflow]');
      if (delWfBtn) {
        const wfId = delWfBtn.getAttribute('data-delworkflow');
        historyStorageService.deleteWorkflow(wfId);
        if (this.workflowState.currentWorkflow && this.workflowState.currentWorkflow.id === wfId) {
          this.workflowState.currentWorkflow = null;
        }
        this.render();
        return;
      }

      // 21. Automated Security Workspace Handlers (One Start Action -> 7-Stage Pipeline)
      const syncSwInputs = () => {
        const ws = this.securityWorkspaceState.currentWorkspace;
        if (!ws) return;
        const urlEl = document.getElementById('sw-url-input');
        const typeEl = document.getElementById('sw-type-select');
        const msgEl = document.getElementById('sw-message-input');
        if (urlEl) ws.input.url = urlEl.value.trim();
        if (typeEl) ws.input.type = typeEl.value;
        if (msgEl) ws.input.message = msgEl.value;
      };

      if (e.target.closest('#sw-new-btn')) {
        if (this.securityWorkspaceState.currentWorkspace?.isRunning) return;
        this.securityWorkspaceState.currentWorkspace = securityWorkspaceService.createWorkspace();
        historyStorageService.setActiveSecurityWorkspaceId(null);
        this.securityWorkspaceState.errorMsg = '';
        this.securityWorkspaceState.uploadProgress = '';
        this.render();
        return;
      }

      if (e.target.closest('#sw-scroll-history-btn')) {
        const histEl = document.getElementById('sw-history-anchor');
        if (histEl) histEl.scrollIntoView({ behavior: 'smooth' });
        return;
      }

      if (e.target.closest('#sw-upload-btn')) {
        const inp = document.getElementById('sw-file-input');
        if (inp) inp.click();
        return;
      }

      const swRemEv = e.target.closest('[data-swremoveev]');
      if (swRemEv) {
        syncSwInputs();
        securityWorkspaceService.removeEvidenceFile(this.securityWorkspaceState.currentWorkspace, swRemEv.getAttribute('data-swremoveev'));
        this.render();
        return;
      }

      if (e.target.closest('#sw-start-auto-btn') || e.target.closest('#sw-rerun-auto-btn')) {
        const forceRerun = Boolean(e.target.closest('#sw-rerun-auto-btn'));
        syncSwInputs();
        this.securityWorkspaceState.errorMsg = '';
        securityWorkspaceService.runAutomatedPipeline(this.securityWorkspaceState.currentWorkspace, {
          forceRerun,
          onUpdate: () => this.render()
        }).catch(err => {
          this.securityWorkspaceState.errorMsg = err.message || 'Automated investigation failed.';
          this.render();
        });
        return;
      }

      const swExportBtn = e.target.closest('[data-swexport]');
      if (swExportBtn) {
        this.securityWorkspaceState.errorMsg = '';
        const fmt = swExportBtn.getAttribute('data-swexport');
        securityWorkspaceService.runExport(this.securityWorkspaceState.currentWorkspace, { format: fmt }, () => this.render()).catch(err => {
          this.securityWorkspaceState.errorMsg = err.message || 'Export failed.';
          this.render();
        });
        return;
      }

      const swOpenBtn = e.target.closest('[data-swopen]');
      if (swOpenBtn) {
        const wsId = swOpenBtn.getAttribute('data-swopen');
        const found = historyStorageService.getSecurityWorkspaceById(wsId);
        if (found) {
          found.isRunning = false;
          this.securityWorkspaceState.currentWorkspace = found;
          historyStorageService.setActiveSecurityWorkspaceId(found.id);
          this.securityWorkspaceState.errorMsg = '';
          this.render();
        }
        return;
      }

      const swDelBtn = e.target.closest('[data-swdel]');
      if (swDelBtn) {
        const wsId = swDelBtn.getAttribute('data-swdel');
        historyStorageService.deleteSecurityWorkspace(wsId);
        if (this.securityWorkspaceState.currentWorkspace?.id === wsId) {
          this.securityWorkspaceState.currentWorkspace = securityWorkspaceService.createWorkspace();
        }
        this.render();
        return;
      }
    });

    // Filter Dropdowns & File Input Change Handlers
    document.addEventListener('change', (e) => {
      if (e.target.id === 'mission-status-filter') {
        this.missionState.statusFilter = e.target.value;
        this.render();
      }
      if (e.target.id === 'sec-verdict-filter-select') {
        this.labState.verdictFilter = e.target.value;
        this.render();
      }
      if (e.target.id === 'studio-template-select') {
        this.syncStudioDraftInputs();
        this.studioState.templateId = e.target.value;
        this.render();
      }
      if (e.target.id === 'studio-code-ext-select') {
        this.syncStudioDraftInputs();
        this.studioState.codeExt = e.target.value;
        this.render();
      }
      if (e.target.id === 'studio-deep-research-chk') {
        this.studioState.runDeepResearch = e.target.checked;
      }
      if (e.target.id === 'studio-history-format-filter') {
        this.studioState.historyFormat = e.target.value;
        this.render();
      }
      if (e.target.id === 'studio-source-file-input') {
        const file = e.target.files && e.target.files[0];
        if (file) {
          if (file.size > 5 * 1024 * 1024) {
            alert('Source file exceeds 5MB limit.');
            return;
          }
          const reader = new FileReader();
          reader.onload = (ev) => {
            this.studioState.sourceText = ev.target.result || '';
            this.studioState.uploadedFileName = file.name;
            this.studioState.sourceModule = 'Document Intelligence';
            this.studioState.sourceRecordId = file.name;
            this.studioState.filename = file.name.replace(/\.[^.]+$/, '');
            this.render();
          };
          reader.readAsText(file);
          e.target.value = '';
        }
      }
      if (e.target.id === 'sw-mobile-step-select') {
        securityWorkspaceService.goToStep(this.securityWorkspaceState.currentWorkspace, e.target.value);
        this.render();
      }
      if (e.target.id === 'sw-file-input') {
        const file = e.target.files && e.target.files[0];
        if (file) {
          if (file.size > 8 * 1024 * 1024) {
            this.securityWorkspaceState.errorMsg = 'Attached file exceeds the 8 MB limit.';
            e.target.value = '';
            this.render();
            return;
          }
          const lower = file.name.toLowerCase();
          const isImg = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes((file.type || '').toLowerCase());
          const isDoc = lower.endsWith('.pdf') || lower.endsWith('.docx') || lower.endsWith('.txt');
          if (!isImg && !isDoc) {
            this.securityWorkspaceState.errorMsg = 'Unsupported file format. Supported: PNG, JPEG, WEBP, PDF, DOCX, TXT.';
            e.target.value = '';
            this.render();
            return;
          }
          this.securityWorkspaceState.errorMsg = '';
          this.securityWorkspaceState.uploadProgress = `Reading ${file.name}...`;
          this.render();
          const reader = new FileReader();
          reader.onload = async (ev) => {
            await securityWorkspaceService.addEvidenceFile(this.securityWorkspaceState.currentWorkspace, {
              name: file.name,
              type: file.type || (lower.endsWith('.pdf') ? 'application/pdf' : (lower.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'text/plain')),
              size: file.size,
              base64: ev.target.result || '',
              isDocument: isDoc
            });
            this.securityWorkspaceState.uploadProgress = `Attached ${file.name}`;
            this.render();
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }
      }
      if (e.target.id === 'sec-file-upload-input') {
        const file = e.target.files && e.target.files[0];
        if (file) {
          if (file.size > 8 * 1024 * 1024) {
            alert('Attached file exceeds the 8 MB limit.');
            e.target.value = '';
            return;
          }
          const lower = file.name.toLowerCase();
          const isImg = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes((file.type || '').toLowerCase());
          const isDoc = lower.endsWith('.pdf') || lower.endsWith('.docx') || lower.endsWith('.txt');
          if (!isImg && !isDoc) {
            alert('Unsupported file format. Please upload PNG, JPEG, WEBP, PDF, DOCX, or TXT.');
            e.target.value = '';
            return;
          }
          const reader = new FileReader();
          reader.onload = (ev) => {
            this.labState.screenshot = {
              name: file.name,
              type: file.type || (lower.endsWith('.pdf') ? 'application/pdf' : (lower.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'text/plain')),
              size: file.size,
              base64: ev.target.result || '',
              isDocument: isDoc
            };
            this.render();
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }
      }
      if (e.target.id === 'wfl-type-select') {
        this.workflowState.inputType = e.target.value;
      }
      if (e.target.id === 'wfl-file-input') {
        const file = e.target.files && e.target.files[0];
        if (file) {
          this.workflowState.attachmentName = file.name;
          if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (ev) => {
              this.workflowState.screenshot = { name: file.name, type: file.type, base64: ev.target.result };
              this.workflowState.attachmentText = '';
              this.render();
            };
            reader.readAsDataURL(file);
          } else {
            const reader = new FileReader();
            reader.onload = (ev) => {
              this.workflowState.attachmentText = ev.target.result || '';
              this.workflowState.screenshot = null;
              this.render();
            };
            reader.readAsText(file);
          }
          e.target.value = '';
        }
      }
      if (e.target.id === 'universal-file-input' || e.target.id === 'image-file-input' || 
          e.target.id === 'chat-universal-file-input' || e.target.id === 'chat-image-file-input') {
        if (e.target.files && e.target.files.length > 0) {
          this.processUploadedFiles(e.target.files);
          e.target.value = '';
        }
      }
    });

    // Chat, Mission, Studio & Security Search Handler
    document.addEventListener('input', (e) => {
      if (e.target.id === 'sidebar-search-input') {
        store.setSearchQuery(e.target.value);
      }
      if (e.target.id === 'studio-history-search-input') {
        this.studioState.historySearch = e.target.value;
        this.render();
        const inp = document.getElementById('studio-history-search-input');
        if (inp) {
          inp.focus();
          inp.selectionStart = inp.selectionEnd = inp.value.length;
        }
      }
      if (e.target.id === 'mission-history-search-input') {
        this.missionState.searchQuery = e.target.value;
        this.render();
        const inp = document.getElementById('mission-history-search-input');
        if (inp) {
          inp.focus();
          inp.selectionStart = inp.selectionEnd = inp.value.length;
        }
      }
      if (e.target.id === 'sec-search-input') {
        this.labState.searchQuery = e.target.value;
        this.render();
        const inp = document.getElementById('sec-search-input');
        if (inp) {
          inp.focus();
          inp.selectionStart = inp.selectionEnd = inp.value.length;
        }
      }
      if (e.target.id === 'chat-user-input') {
        const ta = e.target;
        ta.style.height = 'auto';
        ta.style.height = Math.min(ta.scrollHeight, 180) + 'px';
      }
    });

    // Keyboard Shortcuts (Enter to Send in Chat, Shift+Enter for newline)
    document.addEventListener('keydown', (e) => {
      if (e.target.id === 'chat-user-input' && e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (this.chatState.isGenerating) return;
        const text = e.target.value.trim();
        e.target.value = '';
        e.target.style.height = 'auto';
        this.handleSendChatMessage(text);
      } else if (e.target.id === 'home-unified-input' && e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const text = e.target.value.trim();
        if (text || store.getState().pendingAttachments.length > 0) {
          this.handleWorkspaceCommand(text);
        }
      }
    });

    // Global Paste Listener (Ctrl+V for Screenshots)
    document.addEventListener('paste', (e) => {
      if (e.clipboardData && e.clipboardData.items) {
        for (const item of e.clipboardData.items) {
          if (item.type.indexOf('image') !== -1) {
            const file = item.getAsFile();
            if (file) {
              this.processUploadedFiles([file]);
            }
          }
        }
      }
    });
  }

  attachScrollListener() {
    window.addEventListener('scroll', () => {
      const btn = document.getElementById('scroll-top-btn');
      if (btn) {
        if (window.scrollY > 280) {
          btn.classList.add('visible');
        } else {
          btn.classList.remove('visible');
        }
      }
    });
  }

    /**
   * Premium Real-Time Thinking Indicator & Genuine SSE Streaming Chat Lifecycle
   */
  async handleSendChatMessage(userText, isRegenerate = false, voiceAudio = null) {
    if (this.chatState.isGenerating) return;

    const state = store.getState();
    const attachments = [...state.pendingAttachments];
    store.clearPendingAttachments();
    store.setVoiceState({ transcript: '' });

    // 1. Immediately set response state to 'submitting' and lock generation
    this.chatState.isGenerating = true;
    this.chatState.state = 'submitting';
    this.chatState.abortController = new AbortController();
    this.chatState.accumulatedText = '';
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    this.chatState.currentTime = time;

    this.chatState.lastSubmission = { userText, isRegenerate, voiceAudio };

    // Clear inputs
    const homeInput = document.getElementById('home-unified-input');
    if (homeInput) homeInput.value = '';
    const chatInput = document.getElementById('chat-user-input');
    if (chatInput) {
      chatInput.value = '';
      chatInput.style.height = 'auto';
    }

    if (!userText && attachments.length === 0 && !voiceAudio) {
      this.chatState.isGenerating = false;
      this.chatState.state = 'idle';
      return;
    }

    // 2. Query live messages container in the DOM
    const messagesInner = document.getElementById('chat-messages-inner') || document.getElementById('chat-messages-container');

    // 3. Append user message if not regenerating
    if (!isRegenerate) {
      const currentSessBefore = store.getCurrentSession();
      const isFirstUserTurn = currentSessBefore && (currentSessBefore.isDraft || currentSessBefore.messages.filter(m => m.role === 'user').length === 0);
      const cleanMime = voiceAudio ? (voiceAudio.mimeType || 'audio/webm').split(';')[0].trim() : null;
      // Save user message to store with shouldNotify=false to prevent premature DOM remount
      store.addMessageToCurrent({
        role: 'user',
        text: userText || (voiceAudio ? 'Voice Message' : ''),
        audio: voiceAudio ? {
          base64: voiceAudio.base64,
          mimeType: cleanMime,
          duration: voiceAudio.duration || 0,
          durationFormatted: voiceAudio.durationFormatted || '00:00'
        } : null,
        timestamp: time
      }, false);

      if (isFirstUserTurn && userText && currentSessBefore) {
        const targetSessId = currentSessBefore.id;
        generateSmartChatTitle(userText).then(smartTitle => {
          if (smartTitle) {
            store.renameSession(targetSessId, smartTitle);
          }
        }).catch(() => {});
      }

      if (messagesInner) {
        // Remove welcome empty state if present
        const welcomeState = messagesInner.querySelector('.chat-welcome-container') || messagesInner.querySelector('.chat-empty-state');
        if (welcomeState) welcomeState.remove();

        const formattedUserText = formatStreamingMarkdown(userText, false);
        const userRow = document.createElement('div');
        userRow.className = 'chat-row user-row';
        userRow.innerHTML = `
          <div class="user-bubble-wrapper">
            <div class="chat-bubble user">
              ${voiceAudio ? `
                <div class="voice-note-player-card">
                  <audio controls src="${voiceAudio.base64}" class="voice-html5-player"></audio>
                </div>
              ` : ''}
              ${userText ? `<div class="bubble-body">${formattedUserText}</div>` : ''}
            </div>
            <div class="user-meta-footer">
              <span class="bubble-timestamp">${time}</span>
            </div>
          </div>
        `;
        messagesInner.appendChild(userRow);
      }
    }

    // 4. Immediately display MAHA Thinking Indicator below user's message
    this.chatState.state = 'thinking';
    let liveBubbleWrapper = null;
    if (messagesInner) {
      const welcomeState = messagesInner.querySelector('.chat-welcome-container') || messagesInner.querySelector('.chat-empty-state');
      if (welcomeState) welcomeState.remove();

      liveBubbleWrapper = document.createElement('div');
      liveBubbleWrapper.className = 'chat-row assistant-row';
      liveBubbleWrapper.id = 'maha-live-streaming-row';
      liveBubbleWrapper.innerHTML = `
        <div class="assistant-content-wrapper">
          <div class="assistant-body-content live-stream-text">
            <div class="maha-thinking-dots" aria-label="Thinking">
              <span class="maha-thinking-dot"></span>
              <span class="maha-thinking-dot"></span>
              <span class="maha-thinking-dot"></span>
            </div>
          </div>
        </div>
      `;
      messagesInner.appendChild(liveBubbleWrapper);
      this.userIsScrolledUp = false;
      this.scrollChatToBottom(true);
    }
    this.chatState.currentLiveBubble = liveBubbleWrapper;

    // 5. Show Stop button immediately in composer toolbar
    const actionContainer = document.getElementById('chat-action-btn-container');
    if (actionContainer) {
      actionContainer.innerHTML = `
        <button type="button" class="chat-stop-btn" id="stop-generation-btn" title="Stop generating">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect width="18" height="18" x="3" y="3" rx="2"/></svg>
          <span>Stop</span>
        </button>
      `;
    }

    const textEl = liveBubbleWrapper ? liveBubbleWrapper.querySelector('.live-stream-text') : null;

    // Transition helper: when first genuine chunk arrives, switch from thinking to streaming
    const transitionToStreaming = () => {
      if (this.chatState.state !== 'streaming') {
        this.chatState.state = 'streaming';
        if (liveBubbleWrapper) {
          const contentWrapper = liveBubbleWrapper.querySelector('.assistant-content-wrapper');
          if (contentWrapper && !contentWrapper.querySelector('.assistant-meta-header')) {
            const metaHeader = document.createElement('div');
            metaHeader.className = 'assistant-meta-header';
            metaHeader.innerHTML = `
              <div class="assistant-avatar-box">
                <img src="assets/maha_avatar_round.png" alt="Maha AI" class="assistant-avatar-img" />
              </div>
              <span class="assistant-name-label">Maha AI</span>
              <span class="streaming-live-tag generating-tag">
                <span class="pulse-dot"></span> Streaming...
              </span>
            `;
            contentWrapper.insertBefore(metaHeader, contentWrapper.firstChild);
          }
        }
      }
      if (textEl) {
        textEl.innerHTML = formatStreamingMarkdown(this.chatState.accumulatedText, true) + '<span class="typing-cursor"></span>';
      }
      if (!this.userIsScrolledUp) {
        this.scrollChatToBottom(false);
      }
    };

    const conn = state.aiConnection || {};
    const session = store.getCurrentSession();
    const history = session.messages;

    const audioPayload = voiceAudio ? [{
      base64: voiceAudio.base64,
      type: (voiceAudio.mimeType || 'audio/webm').split(';')[0].trim()
    }] : [];

    // 6. Execute Genuine Streaming without artificial delay
    await streamChatCompletion({
      model: conn.selectedModel || 'gemini-flash-lite-latest',
      messages: history,
      attachments: attachments,
      audios: audioPayload,
      abortSignal: this.chatState.abortController.signal,
      onChunk: (chunk) => {
        if (!this.chatState.isGenerating) return;
        this.chatState.accumulatedText += chunk;
        transitionToStreaming();
      },
      onDone: () => {
        if (!this.chatState.isGenerating) return;
        this.chatState.state = 'completed';
        this.finishStreaming(liveBubbleWrapper, this.chatState.accumulatedText, time, false);
      },
      onError: (err) => {
        if (err.name === 'AbortError') return;
        console.error('Chat stream error:', err);
        this.chatState.isGenerating = false;
        this.chatState.state = 'error';
        this.chatState.abortController = null;

        // Restore send button in composer toolbar
        const actionBox = document.getElementById('chat-action-btn-container');
        if (actionBox) {
          actionBox.innerHTML = `
            <button type="button" class="chat-send-btn" id="chat-send-message-btn" title="Send message">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
            </button>
          `;
        }

        if (liveBubbleWrapper) {
          const contentWrapper = liveBubbleWrapper.querySelector('.assistant-content-wrapper') || liveBubbleWrapper;
          contentWrapper.innerHTML = `
            <div class="chat-error-banner">
              <div class="chat-error-header">
                <span class="chat-error-tag">Request Notice</span>
                <span class="bubble-timestamp">${time}</span>
              </div>
              <div class="chat-error-body">
                ${err.message || 'Stream connection interrupted. Please try again.'}
              </div>
              <div class="chat-error-actions">
                <button type="button" class="chat-retry-btn" id="chat-retry-last-btn" title="Retry sending message">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
                  <span>Retry Submission</span>
                </button>
              </div>
            </div>
          `;
          this.scrollChatToBottom(true);
        }
      }
    });
  }

  finishStreaming(liveBubbleWrapper, text, timestamp, wasStopped = false) {
    if (!this.chatState.isGenerating && !wasStopped) return;
    this.chatState.isGenerating = false;
    this.chatState.state = wasStopped ? 'stopped' : 'completed';
    this.chatState.abortController = null;
    this.chatState.currentLiveBubble = null;

    const finalCleanText = (text || '').trim();
    if (finalCleanText) {
      store.addMessageToCurrent({
        role: 'model',
        text: finalCleanText,
        timestamp: timestamp
      }, false);
    }

    if (liveBubbleWrapper) {
      const contentWrapper = liveBubbleWrapper.querySelector('.assistant-content-wrapper') || liveBubbleWrapper;
      let headerTag = liveBubbleWrapper.querySelector('.streaming-live-tag');
      if (!liveBubbleWrapper.querySelector('.assistant-meta-header')) {
        const metaHeader = document.createElement('div');
        metaHeader.className = 'assistant-meta-header';
        metaHeader.innerHTML = `
          <div class="assistant-avatar-box">
            <img src="assets/maha_avatar_round.png" alt="Maha AI" class="assistant-avatar-img" />
          </div>
          <span class="assistant-name-label">Maha AI</span>
          <span class="bubble-timestamp">${timestamp}</span>
        `;
        contentWrapper.insertBefore(metaHeader, contentWrapper.firstChild);
      } else if (headerTag) {
        headerTag.outerHTML = `<span class="bubble-timestamp">${timestamp}</span>`;
      }
      const textEl = liveBubbleWrapper.querySelector('.live-stream-text');
      if (textEl) {
        textEl.innerHTML = formatStreamingMarkdown(
          finalCleanText || (wasStopped ? '*(Response stopped by user)*' : '*(No response generated)*'),
          false
        );
      }

      // Add actions tray (Copy & Regenerate)
      if (contentWrapper && !contentWrapper.querySelector('.assistant-actions-tray')) {
        const currentSession = store.getCurrentSession();
        const msgIdx = (currentSession.messages.length - 1);
        const tray = document.createElement('div');
        tray.className = 'assistant-actions-tray';
        tray.innerHTML = `
          <button type="button" class="msg-action-btn copy-msg-btn" data-msgtext="${encodeURIComponent(finalCleanText)}" title="Copy response">
            ${icon('copy', 'icon', 12)} <span>Copy</span>
          </button>
          <button type="button" class="msg-action-btn regen-msg-btn" data-msgidx="${msgIdx}" title="Regenerate response">
            ${icon('rotateCcw', 'icon', 12)} <span>Regenerate</span>
          </button>
          <button type="button" class="msg-action-btn export-studio-msg-btn" data-msgidx="${msgIdx}" title="Export response in Creation Studio">
            ${icon('layers', 'icon', 12)} <span>Export in Studio</span>
          </button>
          <button type="button" class="msg-action-btn escalate-mission-msg-btn" data-msgidx="${msgIdx}" title="Continue as Mission Mode task">
            ${icon('zap', 'icon', 12)} <span>Run as Mission</span>
          </button>
        `;
        contentWrapper.appendChild(tray);
      }
    }

    // Restore Send button in composer toolbar
    const actionContainer = document.getElementById('chat-action-btn-container');
    if (actionContainer) {
      actionContainer.innerHTML = `
        <button type="button" class="toolbar-send-btn" id="chat-send-btn" title="Send message">
          ${icon('send', 'icon', 18)}
        </button>
      `;
    }

    if (!this.userIsScrolledUp) {
      this.scrollChatToBottom(false);
    }
  }

  /**
   * Modern Tool-Enabled AI Task Orchestrator Execution
   */
  async handleMissionObjectiveSubmission(goal) {
    if (!goal || !goal.trim()) {
      alert('Please enter an objective for Mission Mode.');
      return;
    }

    const trimmed = goal.trim();
    this.missionState.goalText = trimmed;

    // 1. Understand objective & detect if clarification is needed
    const analysis = missionOrchestrator.understandObjective(trimmed);
    if (analysis.requiresInput) {
      this.missionState.requiresInput = true;
      this.missionState.clarificationPrompt = analysis.clarificationPrompt;
      this.missionState.planPreview = null;
      this.missionState.currentPlan = null;
      this.render();
      return;
    }

    // 2. Formulate dependency-ordered task plan preview
    this.missionState.requiresInput = false;
    this.missionState.currentPlan = null;
    const plan = missionOrchestrator.generatePlan(trimmed);
    this.missionState.planPreview = plan;
    this.render();
  }

  async startOrchestratedMission(plan) {
    if (!plan) return;
    this.missionState.isExecuting = true;
    this.missionState.currentPlan = plan;
    this.missionState.planPreview = null;
    this.missionState.abortController = new AbortController();
    this.render();

    try {
      await missionOrchestrator.executeMission(
        plan,
        {
          onTaskUpdate: (task, updatedPlan) => {
            this.missionState.currentPlan = updatedPlan;
            this.render();
          },
          onPlanUpdate: (updatedPlan) => {
            this.missionState.currentPlan = updatedPlan;
            this.render();
          }
        },
        {
          signal: this.missionState.abortController.signal
        }
      );
    } catch (err) {
      console.error('Mission execution error:', err);
    } finally {
      this.missionState.isExecuting = false;
      this.render();
    }
  }

  /**
   * Legacy compatibility wrapper
   */
  async handleExecuteMission(goal, existingMissionId = null) {
    this.handleMissionObjectiveSubmission(goal);
  }

  buildMissionDeliverableText(plan) {
    if (!plan) return '';
    const dateStr = new Date().toLocaleString();
    let txt = `=================================================================\n`;
    txt += `MAHA AI - MISSION MODE FORENSIC DELIVERABLE REPORT\n`;
    txt += `Generated: ${dateStr}\n`;
    txt += `Platform: MAHA AI by Hubdar Hussain (Vibe Coder · Website Developer)\n`;
    txt += `=================================================================\n\n`;
    txt += `1. MISSION OBJECTIVE:\n${plan.goal}\n\n`;
    txt += `2. VERDICT & THREAT ASSESSMENT:\n`;
    txt += `   Verdict: ${plan.verdict}\n`;
    txt += `   Risk Score: ${plan.riskScore}/100 (${plan.riskClassification})\n`;
    txt += `   Status: Completed with explicit external disclosures\n\n`;
    txt += `3. EXECUTIVE FORENSIC SUMMARY:\n${plan.summary}\n\n`;
    txt += `4. FINDINGS EXTRACTED FROM SUBMITTED CONTENT:\n`;
    if (plan.findings && plan.findings.length > 0) {
      plan.findings.forEach((f, i) => {
        txt += `   [${i+1}] ${f.type}: ${f.value}\n       Note: ${f.note || 'Extracted from content'}\n`;
      });
    } else {
      txt += `   No specific indicators extracted.\n`;
    }
    txt += `\n5. ACTUAL OPERATIONS PERFORMED:\n`;
    (plan.operationsPerformed || []).forEach(op => {
      txt += `   - [EXECUTED] ${op}\n`;
    });
    txt += `\n6. CHECKS NOT PERFORMED (NOT CONFIGURED):\n`;
    (plan.checksNotPerformed || []).forEach(chk => {
      txt += `   - [UNCONFIGURED] ${chk}\n`;
    });
    txt += `\n7. INVESTIGATION SCOPE & LIMITATIONS:\n${plan.limitations}\n\n`;
    txt += `8. RECOMMENDED ACTIONS & SAFETY ADVISORY:\n`;
    (plan.recommendations || []).forEach(r => {
      txt += `   - ${r}\n`;
    });
    txt += `\n=================================================================\n`;
    return txt;
  }

  // ==========================================================================
  // UNIFIED WORKSPACE COMMAND ROUTER (DEEP RESEARCH & DOCUMENT INTELLIGENCE)
  // ==========================================================================
  async handleWorkspaceCommand(text) {
    const cap = this.workspaceState.capability || 'assistant';
    const state = store.getState();
    const conn = state.aiConnection || {};

    if (cap === 'assistant') {
      this.workspaceState.inputText = '';
      store.setTab('maha');
      setTimeout(() => {
        this.handleSendChatMessage(text);
      }, 100);
      return;
    }

    if (cap === 'mission') {
      this.workspaceState.inputText = '';
      store.setTab('mission');
      this.handleMissionObjectiveSubmission(text);
      return;
    }

    if (cap === 'security') {
      this.workspaceState.inputText = '';
      this.labState.inputText = text;
      store.setTab('security');
      return;
    }

    if (cap === 'studio') {
      this.workspaceState.inputText = '';
      this.studioState.instruction = text;
      store.setTab('studio');
      this.handleStudioGenerate();
      return;
    }

    if (cap === 'research') {
      this.workspaceState.isRunning = true;
      this.workspaceState.errorMsg = '';
      this.workspaceState.inputText = text;
      this.render();
      try {
        const resRecord = await workspaceService.runDeepResearch({
          query: text,
          model: conn.selectedModel || 'gemini-flash-lite-latest'
        });
        this.workspaceState.currentResearch = resRecord;
      } catch (err) {
        this.workspaceState.errorMsg = 'Deep Research error: ' + (err.message || err);
      } finally {
        this.workspaceState.isRunning = false;
        this.render();
      }
      return;
    }

    if (cap === 'doc_intel') {
      const pending = state.pendingAttachments || [];
      const docAtt = pending.find(a => a.textContent);
      const docText = text || (docAtt ? docAtt.textContent : '');
      const docName = docAtt ? docAtt.name : 'Submitted Document';
      if (docAtt) store.clearPendingAttachments();

      this.workspaceState.isRunning = true;
      this.workspaceState.errorMsg = '';
      this.render();
      try {
        const docRecord = await workspaceService.runDocumentIntelligence({
          fileName: docName,
          textContent: docText,
          model: conn.selectedModel || 'gemini-flash-lite-latest'
        });
        this.workspaceState.currentDocIntel = docRecord;
        this.workspaceState.inputText = '';
      } catch (err) {
        this.workspaceState.errorMsg = 'Document Intelligence error: ' + (err.message || err);
      } finally {
        this.workspaceState.isRunning = false;
        this.render();
      }
    }
  }

  // ==========================================================================
  // MAHA CREATION STUDIO CONTROLLER METHODS
  // ==========================================================================
  openRecordInStudio(sourceType, record, extraIdx = null, targetFormat = null) {
    this.loadSourceIntoStudio(sourceType, record, extraIdx, targetFormat);
    this.studioState.activeSubtab = 'workbench';
    store.setTab('studio');
  }

  loadSourceIntoStudio(sourceType, record, extraIdx = null, targetFormat = null) {
    let draft = null;
    if (sourceType === 'security') {
      draft = creationStudioService.buildDraftFromSecurityInvestigation(record);
      this.studioState.sourceModule = 'Security Lab';
      this.studioState.sourceRecordId = record.id;
      this.studioState.sourceText = JSON.stringify({ id: record.id, type: record.type, inputContent: record.inputContent, report: record.report }, null, 2);
      this.studioState.instruction = `Create a structured executive security dossier for investigation ${record.id}, preserving the exact verdict, risk score, and extracted evidence.`;
      this.studioState.filename = `security_dossier_${record.id}`;
    } else if (sourceType === 'mission') {
      draft = creationStudioService.buildDraftFromMission(record);
      this.studioState.sourceModule = 'Mission Mode';
      this.studioState.sourceRecordId = record.id;
      this.studioState.sourceText = this.buildMissionDeliverableText(record);
      this.studioState.instruction = `Convert Mission ${record.id} findings, tool outputs, evidence, and scope disclosures into a complete deliverable.`;
      this.studioState.filename = `mission_report_${record.id}`;
    } else if (sourceType === 'research') {
      draft = creationStudioService.buildDraftFromResearch(record);
      this.studioState.sourceModule = 'Deep Research';
      this.studioState.sourceRecordId = record.id;
      this.studioState.sourceText = JSON.stringify({ id: record.id, query: record.query, summary: record.executiveSummary, sources: record.sources }, null, 2);
      this.studioState.instruction = `Create a deliverable from Deep Research ${record.id} preserving all verified sources.`;
      this.studioState.filename = `research_${record.id}`;
    } else if (sourceType === 'doc_intel') {
      draft = creationStudioService.buildDraftFromDocIntel(record);
      this.studioState.sourceModule = 'Document Intelligence';
      this.studioState.sourceRecordId = record.id;
      this.studioState.sourceText = record.rawExcerpt || record.executiveSummary || '';
      this.studioState.instruction = `Turn Document Intelligence analysis ${record.id} into an executive summary or structured deliverable.`;
      this.studioState.filename = `doc_analysis_${record.id}`;
    } else if (sourceType === 'chat') {
      draft = creationStudioService.buildDraftFromChatSession(record, extraIdx);
      this.studioState.sourceModule = 'General Assistant';
      this.studioState.sourceRecordId = record.id;
      const msgs = record.messages || [];
      this.studioState.sourceText = (extraIdx !== null && msgs[extraIdx])
        ? (msgs[extraIdx].text || '')
        : msgs.map(m => `${m.role.toUpperCase()}: ${m.text}`).join('\n\n');
      this.studioState.instruction = `Format the exported consultation notes clearly for stakeholder delivery.`;
      this.studioState.filename = `assistant_deliverable_${record.id}`;
    }

    if (targetFormat) {
      const catMatch = STUDIO_CATEGORIES.find(c => c.formats.includes(targetFormat));
      if (catMatch) {
        this.studioState.category = catMatch.id;
        this.studioState.templateId = catMatch.templates[0].id;
        this.studioState.format = targetFormat;
      }
    }

    if (draft) {
      this.studioState.draft = draft;
      this.studioState.lastExport = null;
      this.studioState.errorMsg = '';
      this.studioState.editingHistoryId = null;
    }
    this.render();
  }

  syncStudioDraftInputs() {
    const instEl = document.getElementById('studio-instruction-input');
    if (instEl) this.studioState.instruction = instEl.value;
    const srcEl = document.getElementById('studio-source-input');
    if (srcEl) this.studioState.sourceText = srcEl.value;
    const fnEl = document.getElementById('studio-filename-input');
    if (fnEl) this.studioState.filename = fnEl.value.trim();

    const draft = this.studioState.draft;
    if (!draft) return;

    const tEl = document.getElementById('studio-draft-title');
    if (tEl) draft.title = tEl.value;
    const stEl = document.getElementById('studio-draft-subtitle');
    if (stEl) draft.subtitle = stEl.value;
    const sumEl = document.getElementById('studio-draft-summary');
    if (sumEl) draft.executiveSummary = sumEl.value;

    const codeEl = document.getElementById('studio-draft-code');
    if (codeEl) {
      draft.code = draft.code || {};
      draft.code.content = codeEl.value;
    }

    const colsEl = document.getElementById('studio-sheet-columns');
    if (colsEl && draft.spreadsheet) {
      draft.spreadsheet.columns = colsEl.value.split(',').map(s => s.trim()).filter(Boolean);
    }

    document.querySelectorAll('.studio-cell-input').forEach(inp => {
      const r = parseInt(inp.getAttribute('data-cellrow'), 10);
      const c = parseInt(inp.getAttribute('data-cellcol'), 10);
      if (draft.spreadsheet && Array.isArray(draft.spreadsheet.rows) && draft.spreadsheet.rows[r]) {
        draft.spreadsheet.rows[r][c] = inp.value;
      }
    });

    document.querySelectorAll('[data-secheading]').forEach(inp => {
      const idx = parseInt(inp.getAttribute('data-secheading'), 10);
      if (draft.sections && draft.sections[idx]) draft.sections[idx].heading = inp.value;
    });
    document.querySelectorAll('[data-secparas]').forEach(ta => {
      const idx = parseInt(ta.getAttribute('data-secparas'), 10);
      if (draft.sections && draft.sections[idx]) {
        draft.sections[idx].paragraphs = ta.value.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
      }
    });
    document.querySelectorAll('[data-secbullets]').forEach(ta => {
      const idx = parseInt(ta.getAttribute('data-secbullets'), 10);
      if (draft.sections && draft.sections[idx]) {
        draft.sections[idx].bullets = ta.value.split(/\n/).map(s => s.trim()).filter(Boolean);
      }
    });

    document.querySelectorAll('[data-slidetitle]').forEach(inp => {
      const idx = parseInt(inp.getAttribute('data-slidetitle'), 10);
      if (draft.slides && draft.slides[idx]) draft.slides[idx].title = inp.value;
    });
    document.querySelectorAll('[data-slidebullets]').forEach(ta => {
      const idx = parseInt(ta.getAttribute('data-slidebullets'), 10);
      if (draft.slides && draft.slides[idx]) {
        draft.slides[idx].bullets = ta.value.split(/\n/).map(s => s.trim()).filter(Boolean);
      }
    });
    document.querySelectorAll('[data-slidenotes]').forEach(ta => {
      const idx = parseInt(ta.getAttribute('data-slidenotes'), 10);
      if (draft.slides && draft.slides[idx]) draft.slides[idx].notes = ta.value;
    });
  }

  handleStudioQuickConvert() {
    const srcText = (this.studioState.sourceText || '').trim();
    const instText = (this.studioState.instruction || '').trim();
    if (!srcText && !instText && !this.studioState.draft) {
      this.studioState.errorMsg = 'Please enter instructions, paste source material, or load a record from Security Lab / Mission Mode / Assistant.';
      this.render();
      return;
    }
    const content = srcText || instText;
    const catObj = STUDIO_CATEGORIES.find(c => c.id === this.studioState.category) || STUDIO_CATEGORIES[0];
    const tmplObj = catObj.templates.find(t => t.id === this.studioState.templateId) || catObj.templates[0];
    const fakeSession = {
      id: this.studioState.sourceRecordId || 'STUDIO-SRC',
      title: instText ? instText.slice(0, 60) : `${tmplObj.label} Deliverable`,
      createdAt: new Date().toLocaleDateString(),
      messages: [{ role: 'model', text: content }]
    };
    const draft = creationStudioService.buildDraftFromChatSession(fakeSession, 0);
    draft.documentType = tmplObj.label;
    draft.sourceModule = this.studioState.sourceModule || 'Creation Studio';
    draft.sourceRecordId = this.studioState.sourceRecordId || null;
    this.studioState.draft = draft;
    this.studioState.errorMsg = '';
    this.studioState.lastExport = null;
    this.render();
  }

  async handleStudioGenerate() {
    if (this.studioState.isGenerating) return;
    if (!this.studioState.instruction.trim() && !this.studioState.sourceText.trim()) {
      this.studioState.errorMsg = 'Please describe the deliverable or attach source material before generating.';
      this.render();
      return;
    }

    this.studioState.isGenerating = true;
    this.studioState.errorMsg = '';
    this.studioState.lastExport = null;
    this.render();

    const conn = store.getState().aiConnection || {};
    try {
      const res = await creationStudioService.generateDraft({
        instruction: this.studioState.instruction,
        sourceText: this.studioState.sourceText,
        sourceModule: this.studioState.runDeepResearch ? 'Deep Research' : (this.studioState.sourceModule || 'Creation Studio'),
        sourceRecordId: this.studioState.sourceRecordId || '',
        category: this.studioState.category,
        templateId: this.studioState.templateId,
        format: this.studioState.format,
        codeExt: this.studioState.codeExt,
        runDeepResearch: this.studioState.runDeepResearch,
        model: conn.selectedModel || 'gemini-flash-lite-latest'
      });
      this.studioState.draft = res.draft;
      if (!this.studioState.filename || this.studioState.filename === 'maha_deliverable') {
        this.studioState.filename = (res.draft.title || 'maha_deliverable').toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 48);
      }
      this.studioState.editingHistoryId = null;
    } catch (err) {
      this.studioState.errorMsg = err.message || 'AI draft generation failed.';
    } finally {
      this.studioState.isGenerating = false;
      this.render();
    }
  }

  async handleStudioExport() {
    if (this.studioState.isExporting || !this.studioState.draft) return;
    this.studioState.isExporting = true;
    this.studioState.errorMsg = '';
    this.studioState.lastExport = null;
    this.render();

    try {
      const res = await creationStudioService.exportAndSaveDeliverable({
        draft: this.studioState.draft,
        format: this.studioState.format,
        filename: this.studioState.filename || this.studioState.draft.title,
        codeExt: this.studioState.codeExt,
        category: this.studioState.category,
        templateId: this.studioState.templateId,
        existingHistoryId: this.studioState.editingHistoryId
      });
      this.studioState.lastExport = res.record;
      this.studioState.editingHistoryId = res.record.id;
    } catch (err) {
      this.studioState.errorMsg = 'Export Validation Failed: ' + (err.message || err);
    } finally {
      this.studioState.isExporting = false;
      this.render();
    }
  }

}

// Bootstrap
function startApp() {
  try {
    const app = new App();
    app.init();
  } catch (err) {
    console.error('MAHA AI bootstrap error:', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startApp);
} else {
  startApp();
}
