import React from 'react';
import { AppScreen, IncidentCase, LocationAdvisory, UiLanguage } from '../types/saheli';

interface DashboardScreenProps {
  uiLang: UiLanguage;
  latestCase?: IncidentCase;
  advisories: LocationAdvisory[];
  onNavigate: (screen: AppScreen) => void;
  onTriggerFakeCall: (caller: string) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  uiLang,
  latestCase,
  advisories,
  onNavigate,
  onTriggerFakeCall,
}) => {
  const isHi = uiLang === 'hi';

  return (
    <section className="screen-card" aria-label="Home Dashboard">
      <div className="dash-head">
        <h2>{isHi ? 'आपका सुरक्षा डैशबोर्ड' : 'Safety & Support Hub'}</h2>
        <p className="subtitle">
          {isHi
            ? 'तुरंत आपातकालीन नंबर देखें या आवाज़/टेक्स्ट में सहायता लें।'
            : 'Access verified helplines immediately or start a guided voice/text support flow.'}
        </p>
      </div>

      {advisories.length > 0 && (
        <button
          type="button"
          className="advisory-alert-btn"
          onClick={() => onNavigate('public_forum')}
        >
          <strong>
            ⚠️ {advisories.length}{' '}
            {isHi ? 'सक्रिय लोकेशन सुरक्षा सलाह (देखें)' : 'Active Community Location Advisory'}
          </strong>
          <span>{advisories[0].advisoryMessage}</span>
        </button>
      )}

      <button type="button" className="emergency-cta" onClick={() => onNavigate('emergency')}>
        <span className="cta-title">
          {isHi ? '🚨 EMERGENCY HELP (आपातकालीन मदद)' : '🚨 EMERGENCY HELP'}
        </span>
        <span className="cta-sub">
          {isHi
            ? '112 • 181 • 1098 • 1930 — सीधे डायल करें'
            : 'Verified 112, 181, 1098 & 1930 clickable dialer links'}
        </span>
      </button>

      <button type="button" className="support-cta" onClick={() => onNavigate('voice_report')}>
        <span className="cta-title">
          {isHi ? '🎙️ SEEK SUPPORT (सहायता शुरू करें)' : '🎙️ SEEK SUPPORT'}
        </span>
        <span className="cta-sub">
          {isHi
            ? 'बोलें या लिखें (Hindi / English / Hinglish)'
            : 'Voice or text intake with AI summary & consent'}
        </span>
      </button>

      <div className="quick-grid">
        <button type="button" className="tile-btn" onClick={() => onNavigate('location')}>
          <strong>📍 {isHi ? 'लोकेशन' : 'Live Location'}</strong>
          <span>{isHi ? 'GPS, पिन व सहमति' : 'GPS, pin & consent'}</span>
        </button>
        <button type="button" className="tile-btn" onClick={() => onNavigate('public_forum')}>
          <strong>🛡️ {isHi ? 'पब्लिक फ़ोरम' : 'Public Forum'}</strong>
          <span>
            {advisories.length} {isHi ? 'लोकेशन एडवाइज़री' : 'Location Advisories'}
          </span>
        </button>
        <button type="button" className="tile-btn" onClick={() => onNavigate('case_tracking')}>
          <strong>📋 {isHi ? 'केस ट्रैकिंग' : 'Case Tracker'}</strong>
          <span>
            {latestCase
              ? `${latestCase.caseId} (${latestCase.status})`
              : isHi
              ? 'केस ID देखें'
              : 'Lookup Case ID'}
          </span>
        </button>
        <button
          type="button"
          className="tile-btn"
          onClick={() => onTriggerFakeCall('Police Control 112')}
        >
          <strong>📞 {isHi ? 'फ़ेक कॉल' : 'Fake Call'}</strong>
          <span>{isHi ? 'रिंगटोन व कॉल आवाज़' : 'Audible ring + voice'}</span>
        </button>
      </div>
    </section>
  );
};
