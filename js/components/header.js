/**
 * MAHA AI - Navigation Header (Home, Maha AI, Security Lab, Mission Mode)
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */
import { icon } from '../icons.js';
import { store } from '../store.js';

export function renderHeader() {
  const state = store.getState();
  const conn = state.aiConnection || {};
  const statusLabel = conn.statusLabel || (conn.isConnected ? 'Gemini Connected' : 'Checking Connection...');
  const dotClass = statusLabel === 'Gemini Connected'
    ? 'dot-connected'
    : (statusLabel === 'Connection Error' ? 'dot-error' : 'dot-unconfigured');

  return `
    <header class="app-header">
      <div class="container header-inner">
        <!-- Brand Logo & Title -->
        <div class="brand-wrapper" id="brand-home-btn" title="MAHA AI — Workspace">
          <div class="brand-logo-box">
            <img 
              src="assets/maha_avatar_round.png" 
              alt="Maha AI" 
              class="brand-logo-img" 
              onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'36\' height=\'36\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%230284C7\' stroke-width=\'2\'><path d=\'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5\'/></svg>'"
            />
          </div>
          <div class="brand-title-group">
            <div class="brand-title">
              MAHA <span class="brand-tag">PRO</span>
            </div>
            <div class="brand-subtitle">Autonomous AI Workspace</div>
          </div>
        </div>

        <!-- Navigation Tabs: Exactly 3 Main Tabs (Home, MAHA AI, Security Workspace) -->
        <nav class="desktop-nav" aria-label="Main Navigation">
          <button class="nav-tab-btn ${state.activeTab === 'home' ? 'active' : ''}" data-tab="home">
            ${icon('home', 'tab-icon', 15)}
            <span>Home</span>
          </button>
          <button class="nav-tab-btn ${state.activeTab === 'maha' ? 'active' : ''}" data-tab="maha">
            ${icon('sparkles', 'tab-icon', 15)}
            <span>MAHA AI</span>
          </button>
          <button class="nav-tab-btn ${state.activeTab === 'workspace' ? 'active' : ''}" data-tab="workspace">
            ${icon('shield', 'tab-icon', 15)}
            <span>Security Workspace</span>
          </button>
        </nav>

        <!-- Right Header Actions -->
        <div class="header-actions">
          <button class="api-status-pill" id="open-ai-settings-btn" title="Gemini API Connection & Settings">
            <span class="status-dot ${dotClass}"></span>
            <span>${statusLabel}</span>
          </button>
        </div>
      </div>
    </header>
  `;
}
