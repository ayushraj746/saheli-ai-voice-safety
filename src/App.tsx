import React, { useState } from 'react';
import { AiReviewScreen } from './components/AiReviewScreen';
import { CaseTrackingScreen } from './components/CaseTrackingScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { EmergencyScreen } from './components/EmergencyScreen';
import { LocationScreen } from './components/LocationScreen';
import { PrivacyLockScreen } from './components/PrivacyLockScreen';
import { PublicForumScreen } from './components/PublicForumScreen';
import { ReviewerDashboard } from './components/ReviewerDashboard';
import { TopNavBar } from './components/TopNavBar';
import { VoiceCommandBar } from './components/VoiceCommandBar';
import { VoiceReportScreen } from './components/VoiceReportScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { useFakeCallAudio } from './hooks/useFakeCallAudio';
import {
  analyzeIncident,
  computeLocationAdvisories,
  createIncidentCase,
  listForumPosts,
  transcribeVoicePayload,
} from './services/apiClient';
import { speakGuidance, stopSpeaking } from './services/voiceSynthesis';
import {
  AdditionalIncidentDetails,
  AppScreen,
  GeoLocationData,
  IncidentAnalysis,
  IncidentCase,
  LanguageCode,
  TranscriptRecord,
  UiLanguage,
  UserProfile,
} from './types/saheli';
import './styles/theme.css';

export function App() {
  const [screen, setScreen] = useState<AppScreen>('welcome');
  const [uiLang, setUiLang] = useState<UiLanguage>('en');
  const [quickHidden, setQuickHidden] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({
    id: `USR-${Date.now()}`,
    anonymous: true,
    isMinor: false,
    preferredLanguage: 'en',
    voiceGuidanceEnabled: true,
    createdAt: new Date().toISOString(),
  });

  const [transcriptRecord, setTranscriptRecord] = useState<TranscriptRecord | undefined>();
  const [analysis, setAnalysis] = useState<IncidentAnalysis | undefined>();
  const [location, setLocation] = useState<GeoLocationData | undefined>();
  const [activeCase, setActiveCase] = useState<IncidentCase | undefined>();

  const {
    activeCaller,
    answered,
    muted,
    setMuted,
    secondsElapsed,
    triggerFakeCall,
    answerFakeCall,
    dismissFakeCall,
    playDualToneRing,
  } = useFakeCallAudio(uiLang);

  const advisories = computeLocationAdvisories(listForumPosts());

  const navigateWithVoice = (next: AppScreen, spokenPrompt?: string) => {
    setScreen(next);
    if (spokenPrompt) {
      speakGuidance(spokenPrompt, uiLang, profile.voiceGuidanceEnabled);
    }
  };

  const activatePrivacyLock = () => {
    stopSpeaking();
    setQuickHidden(true);
  };

  const handleToggleLang = () => {
    const next: UiLanguage = uiLang === 'en' ? 'hi' : 'en';
    setUiLang(next);
    setProfile((p) => ({ ...p, preferredLanguage: next }));
    speakGuidance(
      next === 'hi' ? 'हिंदी भाषा सक्रिय की गई है।' : 'Switched to English voice guidance.',
      next,
      profile.voiceGuidanceEnabled
    );
  };

  const handleVoiceCommand = (rawCommand: string): string => {
    const cmd = rawCommand.toLowerCase();
    if (cmd.includes('hide') || cmd.includes('chhupa') || cmd.includes('lock')) {
      activatePrivacyLock();
      return 'Activated SAHELI Privacy Lock.';
    }
    if (cmd.includes('emergency') || cmd.includes('112') || cmd.includes('help')) {
      navigateWithVoice(
        'emergency',
        uiLang === 'hi'
          ? 'आपातकालीन संपर्क स्क्रीन खोली गई है। 112 या 181 पर कॉल करें।'
          : 'Opening verified emergency helplines 112 and 181.'
      );
      return 'Opened Emergency Helplines.';
    }
    if (cmd.includes('fake call') || cmd.includes('papa') || cmd.includes('call')) {
      triggerFakeCall('Papa');
      return 'Triggered incoming call from Papa.';
    }
    if (cmd.includes('location') || cmd.includes('gps')) {
      navigateWithVoice(
        'location',
        uiLang === 'hi' ? 'लोकेशन और सहमति स्क्रीन खोली गई।' : 'Opening Location and Consent screen.'
      );
      return 'Opened Location screen.';
    }
    if (cmd.includes('forum') || cmd.includes('advisory') || cmd.includes('public')) {
      navigateWithVoice(
        'public_forum',
        uiLang === 'hi' ? 'पब्लिक सेफ्टी फ़ोरम खोला गया।' : 'Opening Public Safety Forum.'
      );
      return 'Opened Public Safety Forum.';
    }
    if (cmd.includes('support') || cmd.includes('report') || cmd.includes('voice')) {
      navigateWithVoice(
        'voice_report',
        uiLang === 'hi' ? 'अपनी समस्या बोलकर बताएं।' : 'Opening voice and text reporting.'
      );
      return 'Opened Voice Reporting.';
    }
    if (cmd.includes('confirm') && analysis) {
      const confirmed = { ...analysis, userConfirmed: true };
      setAnalysis(confirmed);
      navigateWithVoice(
        'location',
        uiLang === 'hi' ? 'सारांश की पुष्टि हो गई है।' : 'Summary confirmed. Moving to location.'
      );
      return 'Confirmed summary and moved to Location.';
    }
    return 'Command recognized. You can say Emergency, Fake Call, Location, Support, Forum, or Hide.';
  };

  const handleVoiceOrTextSubmit = async (
    rawText: string,
    langHint: LanguageCode,
    source: 'voice' | 'text' | 'demo'
  ) => {
    const trn = await transcribeVoicePayload({
      transcriptText: rawText,
      languageHint: langHint,
      source,
    });
    const result = await analyzeIncident(trn.rawText);
    setTranscriptRecord(trn);
    setAnalysis(result);
    navigateWithVoice(
      'ai_review',
      uiLang === 'hi'
        ? `मैंने इसे ${result.category} श्रेणी में समझा है। कृपया सारांश की जांच और पुष्टि करें।`
        : `I categorized this as ${result.category.replace('_', ' ')}. Please review and confirm the summary.`
    );
  };

  const handleConfirmAnalysis = (confirmed: IncidentAnalysis) => {
    setAnalysis(confirmed);
    navigateWithVoice(
      'location',
      uiLang === 'hi'
        ? 'अब आप अपनी लोकेशन और अतिरिक्त विवरण जोड़ सकते हैं।'
        : 'Summary confirmed. You can now add your location and optional details.'
    );
  };

  const handleCompleteLocation = async (params: {
    location?: GeoLocationData;
    sharedWithTrusted: boolean;
    additionalDetails: AdditionalIncidentDetails;
    publicForumOptIn: boolean;
  }) => {
    if (!analysis || !analysis.userConfirmed) return;
    setLocation(params.location);

    const created = await createIncidentCase({
      userId: profile.id,
      transcriptId: transcriptRecord?.id || `TRN-${Date.now()}`,
      analysis,
      location: params.location,
      additionalDetails: params.additionalDetails,
      evidenceNotes: [],
      consent: {
        id: `CNS-${Date.now()}`,
        userId: profile.id,
        locationPermissionGranted: Boolean(params.location),
        sharedWithTrustedContact: params.sharedWithTrusted,
        summaryConfirmedByUser: true,
        publicForumOptIn: params.publicForumOptIn,
        minorSafeguardActive: profile.isMinor,
        timestamp: new Date().toISOString(),
      },
    });

    setActiveCase(created);
    navigateWithVoice(
      'case_tracking',
      uiLang === 'hi'
        ? `आपका केस नंबर ${created.caseId} तैयार हो गया है।`
        : `Your case ${created.caseId} has been created.`
    );
  };

  if (quickHidden) {
    return <PrivacyLockScreen uiLang={uiLang} onUnlock={() => setQuickHidden(false)} />;
  }

  return (
    <div className="app-shell">
      <TopNavBar
        screen={screen}
        uiLang={uiLang}
        voiceGuidance={profile.voiceGuidanceEnabled}
        onToggleVoiceGuidance={() =>
          setProfile((p) => ({ ...p, voiceGuidanceEnabled: !p.voiceGuidanceEnabled }))
        }
        onToggleLang={handleToggleLang}
        onNavigate={(next) => navigateWithVoice(next)}
        onTriggerFakeCall={triggerFakeCall}
        onQuickHide={activatePrivacyLock}
      />

      <main className="main-container">
        <VoiceCommandBar uiLang={uiLang} onCommand={handleVoiceCommand} />

        {screen === 'welcome' && (
          <WelcomeScreen
            profile={profile}
            uiLang={uiLang}
            onSelectLang={(lang) => {
              setUiLang(lang);
              setProfile((p) => ({ ...p, preferredLanguage: lang }));
            }}
            onUpdateProfile={(patch) => setProfile((p) => ({ ...p, ...patch }))}
            onContinue={() =>
              navigateWithVoice(
                'dashboard',
                uiLang === 'hi'
                  ? 'सहेली एआई में आपका स्वागत है। आपातकालीन मदद या सहायता चुनें।'
                  : 'Welcome to Saheli AI. Choose Emergency Help or Seek Support.'
              )
            }
          />
        )}

        {screen === 'dashboard' && (
          <DashboardScreen
            uiLang={uiLang}
            latestCase={activeCase}
            advisories={advisories}
            onNavigate={(next) => navigateWithVoice(next)}
            onTriggerFakeCall={triggerFakeCall}
          />
        )}

        {screen === 'emergency' && (
          <EmergencyScreen
            uiLang={uiLang}
            isMinor={profile.isMinor}
            onBack={() => navigateWithVoice('dashboard')}
            onGoToLocation={() => navigateWithVoice('location')}
            onTriggerFakeCall={triggerFakeCall}
          />
        )}

        {screen === 'voice_report' && (
          <VoiceReportScreen
            uiLang={uiLang}
            initialText={transcriptRecord?.rawText || ''}
            onBack={() => navigateWithVoice('dashboard')}
            onSubmitText={handleVoiceOrTextSubmit}
          />
        )}

        {screen === 'ai_review' && analysis && (
          <AiReviewScreen
            uiLang={uiLang}
            isMinor={profile.isMinor}
            analysis={analysis}
            onRetryVoice={() => navigateWithVoice('voice_report')}
            onConfirmAnalysis={handleConfirmAnalysis}
          />
        )}

        {screen === 'location' && (
          <LocationScreen
            uiLang={uiLang}
            profile={profile}
            initialLocation={location}
            caseId={activeCase?.caseId}
            onBack={() => navigateWithVoice(analysis ? 'ai_review' : 'dashboard')}
            onCompleteLocation={handleCompleteLocation}
          />
        )}

        {screen === 'case_tracking' && (
          <CaseTrackingScreen
            uiLang={uiLang}
            activeCase={activeCase}
            onSelectCase={setActiveCase}
            onOpenForum={() => navigateWithVoice('public_forum')}
            onNewReport={() => {
              setTranscriptRecord(undefined);
              setAnalysis(undefined);
              navigateWithVoice('voice_report');
            }}
          />
        )}

        {screen === 'public_forum' && (
          <PublicForumScreen uiLang={uiLang} onBack={() => navigateWithVoice('dashboard')} />
        )}

        {screen === 'reviewer' && (
          <ReviewerDashboard uiLang={uiLang} onBack={() => navigateWithVoice('dashboard')} />
        )}
      </main>

      {activeCaller && (
        <div className="fake-call-backdrop" role="dialog" aria-label="Simulated Incoming Call">
          <div className="fake-call-card">
            <p className="muted-meta">
              {answered ? `In Call • ${secondsElapsed}s` : 'Incoming Call...'}
            </p>
            <h3>{activeCaller}</h3>
            <div className="fake-call-tools">
              <button type="button" className="chip-btn" onClick={() => setMuted((m) => !m)}>
                {muted ? '🔇 Unmute Ring' : '🔊 Sound ON'}
              </button>
              {!answered && (
                <button type="button" className="chip-btn" onClick={() => playDualToneRing()}>
                  🔔 Ring Again
                </button>
              )}
            </div>
            <div className="fake-call-actions">
              {!answered && (
                <button type="button" className="answer-btn" onClick={answerFakeCall}>
                  Answer
                </button>
              )}
              <button type="button" className="decline-btn" onClick={dismissFakeCall}>
                {answered ? 'End Call' : 'Decline'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
