/**
 * ScamShield PK - Pakistani Threat Detection Engine
 * Team ShieldForge
 */

export function analyzeThreat(input, type = 'text') {
  const text = (input || '').trim();
  if (!text) {
    return {
      verdict: 'Unable to Verify',
      riskScore: 0,
      badgeClass: 'badge-neutral',
      scoreClass: 'score-safe',
      summary: 'Please provide text, SMS, or URL to analyze.',
      flags: ['No input provided for analysis'],
      recommendations: ['Enter a suspicious message or URL above.']
    };
  }

  const lower = text.toLowerCase();
  const flags = [];
  const recommendations = [];
  let riskScore = 0;

  // 1. BISP / Ehsaas 8171 Fraud Detection
  const bispKeywords = ['8171', 'bisp', 'ehsaas', 'benazir', '25000', '35000', 'wazeefa', 'kifalat', 'benazir income'];
  const hasBisp = bispKeywords.some(kw => lower.includes(kw));
  const hasContactPrompt = ['rabta', 'call karein', 'whatsapp', 'number par', 'call us', '03'].some(p => lower.includes(p));
  
  if (hasBisp && hasContactPrompt) {
    flags.push('Unauthorized 8171 / BISP financial disbursement claim from personal number');
    flags.push('Urgent request to contact an unofficial WhatsApp/mobile number');
    riskScore += 85;
    recommendations.push('NEVER send money or call the provided number.');
    recommendations.push('Official BISP messages come ONLY from sender ID "8171", never from a 03xx mobile number.');
    recommendations.push('Forward this SMS and sender number to PTA anti-spam at shortcode 4224.');
  }

  // 2. Banking OTP & Account Suspension Phishing
  const bankKeywords = ['hbl', 'meezan', 'easypaisa', 'jazzcash', 'alflah', 'bank alfalah', 'habib', 'mcb', 'ubl', 'faysal'];
  const otpKeywords = ['otp', 'pin code', 'password', 'verify', 'blocked', 'band kar diya', 'debit card', 'biometric', 'account suspend'];
  
  const hasBank = bankKeywords.some(bk => lower.includes(bk));
  const hasOtpPrompt = otpKeywords.some(ok => lower.includes(ok));

  if (hasOtpPrompt && (hasBank || lower.includes('account') || lower.includes('card'))) {
    flags.push('Impersonation of Pakistani banking or digital wallet provider (Easypaisa/JazzCash/Bank)');
    flags.push('Social engineering coercion: Threatening account suspension or requesting OTP/PIN credentials');
    riskScore += 90;
    recommendations.push('NEVER disclose your 4-digit or 6-digit OTP, PIN, or CVV to anyone.');
    recommendations.push('Pakistani banks and digital wallets NEVER ask for your OTP over phone, SMS, or WhatsApp.');
    recommendations.push('If you already shared credentials, immediately call your bank helpline to freeze your account.');
  }

  // 3. Fake Armed Forces / Government Recruitment
  const jobKeywords = ['pak army', 'pak navy', 'customs', 'fbr', 'recruitment', 'challan fee', 'direct joining', 'pakistan air force'];
  const hasJob = jobKeywords.some(jk => lower.includes(jk));
  if (hasJob && (lower.includes('easypaisa') || lower.includes('jazzcash') || lower.includes('fee send'))) {
    flags.push('Fake government / Armed Forces recruitment asking for fee via personal mobile wallet');
    riskScore += 75;
    recommendations.push('Official recruitment is conducted solely via .gov.pk portals and verified testing agencies.');
    recommendations.push('Do NOT transfer application fees to individual mobile accounts.');
  }

  // 4. URL / Link Analysis
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const urls = text.match(urlRegex) || [];
  if (urls.length > 0 || type === 'url') {
    const targetUrl = urls[0] || text;
    try {
      const parsed = new URL(targetUrl.startsWith('http') ? targetUrl : `https://${targetUrl}`);
      const hostname = parsed.hostname.toLowerCase();

      // Suspicious TLD check
      const suspiciousTLDs = ['.xyz', '.top', '.click', '.club', '.tk', '.work', '.vip', '.gq', '.cf', '.buzz'];
      if (suspiciousTLDs.some(tld => hostname.endsWith(tld))) {
        flags.push(`Suspicious top-level domain detected (${hostname}) frequently utilized by phishing campaigns`);
        riskScore += 45;
      }

      // Typosquatting / brand spoofing
      if (hostname.includes('easypa') && !hostname.endsWith('easypaisa.com.pk')) {
        flags.push('Suspected Easypaisa brand impersonation domain');
        riskScore += 80;
      }
      if (hostname.includes('jazz') && !hostname.endsWith('jazzcash.com.pk') && !hostname.endsWith('jazz.com.pk')) {
        flags.push('Suspected JazzCash brand impersonation domain');
        riskScore += 80;
      }
      if (hostname.includes('hbl') && !hostname.endsWith('hbl.com')) {
        flags.push('Suspected HBL brand impersonation domain');
        riskScore += 80;
      }

      // IP address in URL
      if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) {
        flags.push('Raw IP address utilized instead of a registered domain name');
        riskScore += 50;
      }
    } catch {
      flags.push('Malformed or deceptive URL structure');
      riskScore += 30;
    }
  }

  // Normal / Safe baseline if no indicators found
  if (flags.length === 0) {
    return {
      verdict: 'No Major Indicators Found',
      riskScore: 12,
      badgeClass: 'badge-safe',
      scoreClass: 'score-safe',
      summary: 'Automated inspection detected no signature patterns of known Pakistani scam campaigns.',
      flags: ['No overt phishing signatures or credential theft triggers detected', 'Standard message syntax observed'],
      recommendations: [
        'Always verify sender identity before executing financial transfers.',
        'Never forward one-time passcodes (OTPs) under any circumstances.'
      ]
    };
  }

  // Calibrated Verdict
  riskScore = Math.min(riskScore, 98);
  if (riskScore >= 70) {
    return {
      verdict: 'High Risk (Critical Threat)',
      riskScore,
      badgeClass: 'badge-critical',
      scoreClass: 'score-critical',
      summary: 'High probability of active Pakistani fraud or credential theft operation.',
      flags,
      recommendations
    };
  } else {
    return {
      verdict: 'Suspicious (Proceed with Caution)',
      riskScore,
      badgeClass: 'badge-warning',
      scoreClass: 'score-warning',
      summary: 'Unverified sender patterns or deceptive wording detected.',
      flags,
      recommendations: [
        'Do not click any embedded links or call back unverified numbers.',
        'Cross-reference independently via official corporate helplines.',
        ...recommendations
      ]
    };
  }
}
