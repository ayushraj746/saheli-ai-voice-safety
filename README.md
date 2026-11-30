# SAHELI AI — Two-Way Voice-First Women's Safety & Community Advisory Platform

SAHELI AI is a privacy-first, two-way voice-enabled web application built in **React + TypeScript + Vite** for women and girls across India. It supports natural speech and text in **Hindi, English, and Hinglish**, pairs AI incident triage with mandatory human confirmation, provides explicit-permission live GPS and locality search, and powers an anonymized **Public Safety Forum** with automatic **Location Advisories**.

---

## Key Features

1. **Two-Way Voice Guidance & Hands-Free Voice Command Bar (`VoiceCommandBar.tsx`, `voiceSynthesis.ts`)**
   - Spoken Hindi (`hi-IN`) and English (`en-IN`) readback using the Web Speech API (`window.speechSynthesis`).
   - Persistent voice command listener across every screen supporting commands like `"Emergency 112"`, `"Fake call Papa"`, `"Get location"`, `"Confirm"`, `"Public forum"`, and `"Hide screen"`.
2. **Loud Dual-Tone Fake Call Deterrent (`useFakeCallAudio.ts`)**
   - Synthesizes a realistic dual-tone ring cadence (`523 Hz + 659 Hz`) via Web Audio API with `AudioContext.resume()`, mute/unmute & ring-test controls, and a spoken caller reassurance line when answered.
3. **Wispr-Ready Dictation & Filler Cleanup (`VoiceReportScreen.tsx`, `aiPipeline.ts`)**
   - Cleans spoken hesitation fillers (*"uh, um, matlab, basically..."*) into a structured factual summary while keeping an expandable raw transcript view.
4. **Explicit-Permission Live GPS + Exact Town/Locality Search (`useGeolocation.ts`, `LocationScreen.tsx`)**
   - Directly requests browser geolocation permission (`navigator.geolocation.getCurrentPosition` with `enableHighAccuracy: true`) and displays live permission status (`Prompt / Granted / Blocked`).
   - Includes OpenStreetMap Nominatim place search (e.g., `"Paterhi Belsar, Bihar"`), exact `lat, lng` coordinate entry, interactive pin placement, and consent-gated WhatsApp/SMS/clipboard sharing.
5. **Structured Private Incident Details & Evidence Locker (`LocationScreen.tsx`, `CaseTrackingScreen.tsx`)**
   - Optional fields for **Vehicle Number / Description**, **Approximate Time**, and **Witness / CCTV Note** saved privately to your Case ID and downloadable `.txt` Case Record.
6. **Smart Anonymized Public Safety Forum with Single-Vote Guard & Comment Edit/Delete (`PublicForumScreen.tsx`, `apiClient.ts`)**
   - **Single-Vote Toggle Enforcement:** Each user session can add at most **one** `👍 Helpful` vote and **one** `🛡️ Faced This Too` confirmation per post (clicking again toggles/removes your vote rather than inflating counts).
   - **Own Comment Ownership (`Edit` & `Delete`):** Users can edit or delete the comments they post on any alert, with automatic phone/plate PII redaction preserved on every edit.
   - Spoken **Location Advisory** banners when multiple reports cluster in the same locality, plus a **`+ Post Alert`** composer.
7. **Discreet Privacy Screen Lock (`PrivacyLockScreen.tsx`)**
   - Single-tap or voice-triggered (`"Hide"`) plum privacy lock screen that pauses voice audio, hides sensitive case details, and offers one-tap resume or `112` dialer access.
8. **Authorized Reviewer Queue (`ReviewerDashboard.tsx`)**
   - PIN-protected (`2026`) reviewer queue with category/urgency filters, case workflow status transitions, and immutable audit logs.

---

## Project Structure

```text
saheli-ai/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── types/
    │   └── saheli.ts
    ├── data/
    │   └── constants.ts
    ├── hooks/
    │   ├── useFakeCallAudio.ts
    │   └── useGeolocation.ts
    ├── services/
    │   ├── aiPipeline.ts
    │   ├── apiClient.ts
    │   └── voiceSynthesis.ts
    ├── components/
    │   ├── TopNavBar.tsx
    │   ├── VoiceCommandBar.tsx
    │   ├── WelcomeScreen.tsx
    │   ├── DashboardScreen.tsx
    │   ├── EmergencyScreen.tsx
    │   ├── VoiceReportScreen.tsx
    │   ├── AiReviewScreen.tsx
    │   ├── LocationScreen.tsx
    │   ├── CaseTrackingScreen.tsx
    │   ├── PublicForumScreen.tsx
    │   ├── PrivacyLockScreen.tsx
    │   └── ReviewerDashboard.tsx
    └── styles/
        └── theme.css
```

---

## Local Setup & Installation

### Prerequisites
- **Node.js** v18 or higher (`node -v`)
- **npm** v9 or higher (`npm -v`)

### Steps
1. Extract `saheli-ai-complete-v2.zip` and open your terminal inside the `saheli-ai` directory:
   ```bash
   cd saheli-ai
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173` in Chrome or Edge.

---

## Safety & Privacy Architecture
- **No Unconfirmed Auto-Submission:** AI-generated summaries require explicit user confirmation before creating a Case ID.
- **Zero Auto-Location Sharing:** GPS coordinates are never transmitted externally without explicit consent checkbox verification.
- **PII & Plate Redaction:** Community forum posts and comments automatically redact phone numbers, email addresses, names, and Indian vehicle registration numbers (`BR-01-XX-1234`).
