/**
 * MAHA AI - Authentication-Ready Account & Ownership Architecture
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 *
 * Current Buildathon Mode: Guest Access enabled by default without forced login.
 * Production Architecture Blueprint:
 *  - Replace guest principal with server-verified session cookie / Firebase Auth / OAuth2 JWT.
 *  - Enforce backend row-level authorization (ownerId === req.user.uid) on all APIs.
 *  - Never use LocalStorage as an authorization boundary.
 */

export const AUTH_ARCHITECTURE_BLUEPRINT = {
  mode: 'guest_access',
  recommendedProvider: 'Firebase Authentication / OAuth 2.0 + HTTP-Only Session Cookies',
  dataIsolationModel: 'Per-record ownerId & visibility scoping enforced on backend',
  cloudSyncReady: true
};

export const authService = {
  getCurrentPrincipal() {
    // Guest mode active for frictionless buildathon testing;
    // Future server-verified /api/auth/session will hydrate authenticated user here.
    return {
      isAuthenticated: false,
      isGuest: true,
      ownerId: 'guest_local',
      displayName: 'Guest Workspace',
      email: null
    };
  },

  getOwnerId() {
    return this.getCurrentPrincipal().ownerId;
  },

  attachOwnership(record) {
    if (!record || typeof record !== 'object') return record;
    const principal = this.getCurrentPrincipal();
    return {
      ...record,
      ownerId: record.ownerId || principal.ownerId,
      visibility: record.visibility || 'private'
    };
  },

  scopeRecordsToCurrentOwner(records = []) {
    const ownerId = this.getOwnerId();
    if (!Array.isArray(records)) return [];
    return records.filter(r => !r.ownerId || r.ownerId === ownerId);
  }
};
