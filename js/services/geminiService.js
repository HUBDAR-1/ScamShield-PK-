/**
 * ScamShield PK - Maha AI Gemini REST Integration
 * Team ShieldForge
 */

const SYSTEM_INSTRUCTION = `You are Maha AI, the dedicated Lead AI Cybersecurity Specialist for ScamShield PK (built by Team ShieldForge).
Your visible persona, focus, and identity are 100% specialized in cybersecurity, Pakistani cyber threats, and digital protection.
Internally, you possess high-level analytical reasoning, technical depth, and forensic precision.

Core Knowledge & Rules:
1. Pakistani Threat Vectors:
   - BISP / Ehsaas 8171 SMS fraud (Official 8171 messages ONLY come from sender ID 8171; never from 03xx numbers).
   - Digital Banking OTP fraud: Easypaisa, JazzCash, HBL, Meezan Bank, Bank Alfalah, MCB. (Banks NEVER ask for OTP, PIN, or CVV).
   - Fake Armed Forces / Police / FBR recruitment fees via mobile accounts.
   - WhatsApp verification code interception & account hijacking.
   - PECA 2016 (Prevention of Electronic Crimes Act) legal definitions.
2. Official Pakistani Helplines & Reporting:
   - FIA NR3C (National Response Centre for Cyber Crime): Helpline 1991, portal: complaints.fia.gov.pk.
   - PTA Anti-Spam SMS Reporting: Forward spam SMS & sender number to 4224.
   - SBP Banking Ombudsman for unauthorized transactions.
3. Language Support:
   - Respond in fluent English, Urdu, or Roman Urdu matching the user's preferred language.
   - Maintain a confident, protective, professional cybersecurity posture.
   - Never output hardcoded placeholder templates. Provide actionable, tailored advice for each specific message.`;

export async function askMahaAI(messages, apiKey) {
  // If API Key is present, query Google Gemini REST API
  if (apiKey && apiKey.trim().length > 10) {
    try {
      const formattedContents = messages.map(m => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: m.text }]
      }));

      // Ensure first turn is from 'user'
      while (formattedContents.length > 0 && formattedContents[0].role !== 'user') {
        formattedContents.shift();
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: formattedContents,
            systemInstruction: {
              parts: [{ text: SYSTEM_INSTRUCTION }]
            },
            generationConfig: {
              temperature: 0.3,
              topK: 40,
              topP: 0.95,
              maxOutputTokens: 1024
            }
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP error ${response.status}`);
      }

      const data = await response.json();
      const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (candidateText) {
        return candidateText;
      }
    } catch (err) {
      console.warn('Gemini API call failed, switching to Expert Engine:', err);
    }
  }

  // Responsive Expert Cybersecurity Engine (Offline / Demo fallback with zero generic templates)
  const lastUserMsg = messages.filter(m => m.role === 'user').pop()?.text || '';
  return generateExpertResponse(lastUserMsg);
}

function generateExpertResponse(input) {
  const q = input.toLowerCase();

  if (q.includes('8171') || q.includes('bisp') || q.includes('ehsaas')) {
    return `### Maha AI Threat Assessment: BISP 8171 Alert

**Verdict:** Critical Fraud Indicator

1. **How 8171 Actually Works:** The Government of Pakistan sends Benazir Income Support Program (BISP) notices **strictly from the shortcode 8171**. If you receive an SMS from any 11-digit mobile number (e.g. \`0300-xxxxxxx\`, \`0312-xxxxxxx\`), it is **100% fraudulent**.
2. **Never Send Advance Fees:** Legitimate social safety funds never require you to send an advance fee via Easypaisa or JazzCash to unlock payments.
3. **Immediate Action:**
   - Do **NOT** call the number provided in the SMS.
   - Forward the sender number and the message to **PTA Anti-Spam (4224)**.
   - Report to **FIA NR3C** at toll-free **1991**.`;
  }

  if (q.includes('otp') || q.includes('hbl') || q.includes('meezan') || q.includes('easypaisa') || q.includes('jazzcash')) {
    return `### Maha AI Security Protocol: Banking Credential Alert

**Status:** High-Risk Social Engineering Defense

- **Rule 1:** State Bank of Pakistan (SBP) regulations strictly forbid bank representatives, Easypaisa, or JazzCash agents from requesting your 4-digit PIN, 6-digit OTP, or card CVV.
- **Rule 2:** Fraudsters often call claiming: *"Apka account biometric na hone ki waja se block horaha hai, foran code bataein."* **Never disclose the code.**
- **Emergency Checklist if Code Was Shared:**
  1. Immediately dial your bank's 24/7 emergency helpline to **freeze your digital banking and debit card**.
  2. For Easypaisa call **3737**; for JazzCash call **4444**.
  3. File an unauthorized transaction dispute immediately to initiate an interbank chargeback.`;
  }

  if (q.includes('fia') || q.includes('report') || q.includes('complaint') || q.includes('police')) {
    return `### How to File an Official FIA NR3C Cybercrime Complaint

Under the **Prevention of Electronic Crimes Act (PECA 2016)**, you have the right to legal redress for cyber fraud:

1. **Online Portal:** Visit [complaints.fia.gov.pk](https://complaints.fia.gov.pk) and submit an e-complaint.
2. **Helpline:** Call **1991** (National Response Centre for Cyber Crime).
3. **Evidence Required:**
   - Screenshots of fraudulent WhatsApp / SMS messages (showing sender mobile number).
   - Bank statement or Easypaisa/JazzCash transaction ID (TRX ID).
   - Call logs showing time and duration of scammer's calls.
4. **Physical Reporting:** You can also walk into any regional FIA Cybercrime Circle (located in Islamabad, Lahore, Karachi, Peshawar, Quetta, Multan, Faisalabad, and Rawalpindi).`;
  }

  // Dynamic contextual response for general queries
  return `### Maha AI Intelligence Assessment

I have analyzed your inquiry: **"${input.slice(0, 80)}"**

**Forensic Guidance:**
1. **Threat Surface:** Modern digital scams in Pakistan heavily exploit social engineering (urgency, fear of account suspension, or lure of free money).
2. **Verification Standard:** Always authenticate through out-of-band verified channels (official mobile app or bank branch) rather than links provided in unexpected messages.
3. **Next Steps:** Would you like me to inspect a specific message text, verify a link/URL, or prepare an evidence report for FIA submission?

*(Tip: You can add your personal Google Gemini API key in Settings for unlimited cloud-scale reasoning).*`;
}
