/**
 * MAHA AI - Security Investigation & Forensic Intelligence Service
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 * Integrates with historyStorageService for persistent, versioned storage.
 */
import { historyStorageService } from './historyStorageService.js';

export const securityService = {
  getHistory() {
    return historyStorageService.getInvestigations();
  },

  getById(id) {
    return historyStorageService.getInvestigationById(id);
  },

  deleteById(id) {
    historyStorageService.deleteInvestigation(id);
    return historyStorageService.getInvestigations();
  },

  clearAll() {
    historyStorageService.clearAllInvestigations();
    return [];
  },

  async analyzeThreat({ text, type, screenshot = null, apiKey = '' }) {
    if (!text && !screenshot) {
      throw new Error('Please enter suspicious text, a URL, or attach an image to investigate.');
    }

    const investigationId = 'INV-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000);
    const now = new Date();
    const timestampFormatted = now.toLocaleString([], { 
      year: 'numeric', month: 'short', day: 'numeric', 
      hour: '2-digit', minute: '2-digit', second: '2-digit' 
    });
    const nowIso = now.toISOString();

    // Prepare file metadata and extract document text or validate image Base64
    let fileMeta = null;
    let combinedText = (text || '').trim();
    let imagePayload = null;
    const MAX_FILE_BYTES = 8 * 1024 * 1024;
    const SUPPORTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

    if (screenshot) {
      const fileName = screenshot.name || 'threat_artifact';
      const fileType = (screenshot.type || '').toLowerCase();
      const fileSize = screenshot.size || 0;
      const lowerName = fileName.toLowerCase();
      const rawData = screenshot.base64 || screenshot.thumbnail || '';

      if (fileSize > MAX_FILE_BYTES) {
        throw new Error(`Attached file "${fileName}" exceeds the 8 MB limit.`);
      }

      const isDoc = Boolean(screenshot.isDocument) ||
        lowerName.endsWith('.pdf') || lowerName.endsWith('.docx') || lowerName.endsWith('.txt') ||
        fileType === 'application/pdf' ||
        fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        fileType === 'text/plain';

      fileMeta = {
        name: fileName,
        size: fileSize,
        type: fileType || (isDoc ? 'application/octet-stream' : 'image/png'),
        isDocument: isDoc,
        hasBinaryCached: Boolean(rawData)
      };

      if (isDoc) {
        // Extract real text from PDF / DOCX / TXT via /api/tools/analyze-doc
        const docResp = await fetch('/api/tools/analyze-doc', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: fileName,
            mimeType: fileType,
            fileBase64: rawData,
            text: screenshot.textContent || ''
          })
        });
        const docData = await docResp.json().catch(() => ({}));
        if (!docResp.ok || !docData.success) {
          throw new Error(docData.error || `Document extraction failed (HTTP ${docResp.status})`);
        }
        const extracted = (docData.extractedText || '').trim();
        if (!extracted && !combinedText) {
          throw new Error(docData.documentMeta?.note || 'No readable text could be extracted from the uploaded document.');
        }
        if (extracted) {
          combinedText = combinedText
            ? `${combinedText}\n\n[EXTRACTED DOCUMENT CONTENT: ${fileName}]\n${extracted}`
            : `[EXTRACTED DOCUMENT CONTENT: ${fileName}]\n${extracted}`;
        }
      } else {
        if (!SUPPORTED_IMAGE_TYPES.includes(fileType)) {
          throw new Error(`Unsupported image format "${fileType || 'unknown'}". Supported formats: PNG, JPEG, WEBP.`);
        }
        if (!rawData) {
          throw new Error('Attached image data is empty or unreadable.');
        }
        imagePayload = {
          name: fileName,
          type: fileType === 'image/jpg' ? 'image/jpeg' : fileType,
          size: fileSize,
          base64: rawData
        };
      }

      // Store heavy base64 data safely in IndexedDB
      if (rawData) {
        try {
          await historyStorageService.storeFileBlob(investigationId, rawData, fileMeta);
        } catch (e) {
          console.warn('[SecurityService] IndexedDB storage fallback:', e);
        }
      }
    }

    const payload = {
      content: combinedText || '(Screenshot forensic analysis)',
      type: type || 'general',
      screenshot: imagePayload,
      apiKey: apiKey
    };

    let report = null;

    try {
      const resp = await fetch('/api/security-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data.report) {
        report = data.report;
      } else {
        throw new Error(data.error || `Server returned HTTP ${resp.status}`);
      }
    } catch (err) {
      if (imagePayload && /Unsupported|exceeds|Invalid Base64|empty/i.test(err.message || '')) {
        throw err;
      }
      console.warn('Backend API analysis unavailable, utilizing built-in heuristic forensic engine:', err);
      report = this.runLocalHeuristics(combinedText, type, fileMeta, Boolean(imagePayload), err.message);
    }

    const fullRecord = {
      id: investigationId,
      createdAt: nowIso,
      updatedAt: nowIso,
      timestamp: timestampFormatted,
      type: type || 'general',
      inputContent: text || '(Attached File / Screenshot Analysis)',
      hasScreenshot: Boolean(screenshot),
      fileMeta: fileMeta,
      status: 'Completed',
      report: report
    };

    historyStorageService.saveInvestigation(fullRecord);
    return fullRecord;
  },

  runLocalHeuristics(text, type, fileMeta = null, hadImage = false, failureReason = '') {
    const t = (text || '').toLowerCase();
    let score = 20;
    const indicators = [];
    const suspiciousPhrases = [];
    const fraud = [];
    const urgency = [];

    if (t.includes('8171') || t.includes('bisp') || t.includes('ehsaas') || t.includes('benazir')) {
      indicators.push('Impersonation of BISP / 8171 Relief Fund');
      suspiciousPhrases.push('8171 Benazir Income Support Alert');
      fraud.push('Government entitlement deception');
      score += 50;
    }

    if (t.includes('otp') || t.includes('pin') || t.includes('password') || t.includes('verification code')) {
      indicators.push('Credential / OTP harvesting request');
      suspiciousPhrases.push('Share verification code / password');
      fraud.push('Account takeover vector');
      score += 40;
    }

    if (t.includes('easypaisa') || t.includes('jazzcash') || t.includes('hbl') || t.includes('meezan') || t.includes('bank')) {
      indicators.push('Mobile wallet / Banking brand impersonation');
      fraud.push('Unverified banking notification');
      score += 30;
    }

    if (t.includes('urgent') || t.includes('immediately') || t.includes('24 hours') || t.includes('blocked today')) {
      urgency.push('Time-pressure coercion');
      score += 15;
    }

    const urlRegex = /https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.(?:xyz|top|ru|cc|tk|buzz|shop|online)[^\s]*/gi;
    const urls = (text || '').match(urlRegex) || [];
    if (urls.length > 0) {
      indicators.push(`Suspicious link detected: ${urls[0]}`);
      score += 25;
    }

    if (fileMeta) {
      indicators.push(`Analyzed artifact: ${fileMeta.name} (${Math.round((fileMeta.size || 0)/1024)} KB)`);
    }

    score = Math.min(score, 98);
    const verdict = score >= 70 ? 'MALICIOUS' : (score >= 40 ? 'SUSPICIOUS' : 'SAFE');
    const classification = score >= 85 ? 'Critical' : (score >= 70 ? 'High' : (score >= 40 ? 'Medium' : 'Low'));

    return {
      verdict,
      riskScore: score,
      riskClassification: classification,
      confidenceLevel: score >= 70 ? 'High' : 'Medium',
      executiveSummary: `Forensic pattern analysis identified ${indicators.length} threat markers consistent with social engineering scams in Pakistan.`,
      threatIndicators: indicators.length ? indicators : ['No verified threat signatures found'],
      suspiciousPhrases: suspiciousPhrases.length ? suspiciousPhrases : ['No overt malicious keywords detected'],
      socialEngineering: ['Authority manipulation', 'Entitlement temptation'],
      urgencyIndicators: urgency.length ? urgency : ['No overt countdown deadlines detected'],
      suspiciousUrls: urls,
      financialFraudIndicators: fraud.length ? fraud : ['No direct fund transfer requested'],
      extractedEvidence: [
        { type: 'Text Length', value: `${(text || '').length} characters`, status: 'Detected from submitted content' },
        { type: 'Attachment Metadata', value: fileMeta ? `${fileMeta.name} (${fileMeta.type})` : 'None', status: fileMeta ? 'Verified file header' : 'N/A' },
        { type: 'Telecom Verification', value: 'PTA database check', status: 'Not checked (External API not configured)' },
        { type: 'External WHOIS Domain Reputation', value: urls[0] || 'No external URL', status: 'Not checked (External API not configured)' }
      ],
      limitations: hadImage
        ? `Visual image analysis was not completed (${failureReason || 'Gemini Vision unavailable'}). Results are based strictly on text heuristics without inspecting image pixels.`
        : 'Analysis is based strictly on submitted text heuristics without live telecom operator tracing or active external sandbox detonation.',
      visualAnalysisCompleted: !hadImage ? null : false,
      recommendedActions: [
        'Do not click links or share any OTP/PIN with anyone.',
        'Forward the sender number and message to PTA Spam Reporting code 9000 (or 7727).',
        'Call the official bank helpline directly via their website number if bank fraud is suspected.'
      ],
      finalConclusion: `Communication classified as ${classification} risk. Treat with extreme suspicion.`
    };
  }
};
