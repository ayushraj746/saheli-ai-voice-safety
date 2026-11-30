import React from 'react';
import { UiLanguage, UserProfile } from '../types/saheli';

interface WelcomeScreenProps {
  profile: UserProfile;
  uiLang: UiLanguage;
  onSelectLang: (lang: UiLanguage) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onContinue: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  profile,
  uiLang,
  onSelectLang,
  onUpdateProfile,
  onContinue,
}) => {
  const isHi = uiLang === 'hi';

  return (
    <section className="screen-card" aria-label="Welcome and Privacy">
      <div className="hero-badge">SAHELI AI • TWO-WAY VOICE SAFETY PLATFORM</div>
      <h1>
        {isHi
          ? 'आवाज़ से सुरक्षित सहायता और समुदाय सुरक्षा'
          : 'Two-Way Voice Safety & Support Across India'}
      </h1>
      <p className="subtitle">
        {isHi
          ? 'बोलकर अपनी स्थिति बताएं, AI से हिंदी/अंग्रेज़ी में सलाह सुनें, और अपनी सहमति से मदद या कम्युनिटी अलर्ट साझा करें।'
          : 'Speak naturally in Hindi, English, or Hinglish—hear calm spoken guidance, verify helplines, and stay in full control of your privacy.'}
      </p>

      <div className="field-group">
        <label className="field-label">{isHi ? 'भाषा चुनें / Language' : 'Choose Language'}</label>
        <div className="seg-row two-col">
          <button
            type="button"
            className={`seg-btn ${uiLang === 'en' ? 'active' : ''}`}
            onClick={() => onSelectLang('en')}
          >
            English
          </button>
          <button
            type="button"
            className={`seg-btn ${uiLang === 'hi' ? 'active' : ''}`}
            onClick={() => onSelectLang('hi')}
          >
            हिंदी (Hindi)
          </button>
        </div>
      </div>

      <div className="privacy-box">
        <h3>{isHi ? 'गोपनीयता व सुरक्षा वचन' : 'Privacy & Consent Commitments'}</h3>
        <ul>
          <li>
            {isHi
              ? 'बिना नाम या अकाउंट बनाए (Anonymous) तुरंत उपयोग करें।'
              : 'Use anonymously without mandatory registration or public exposure.'}
          </li>
          <li>
            {isHi
              ? 'AI सारांश आपकी पुष्टि के बिना आगे नहीं भेजा जाता।'
              : 'AI summaries are never submitted without your explicit confirmation.'}
          </li>
          <li>
            {isHi
              ? 'पब्लिक फ़ोरम में आपका नाम, फ़ोन या गाड़ी नंबर कभी प्रकाशित नहीं होता।'
              : 'Public Forum posts are strictly anonymized—names, phones, and plate numbers are stripped.'}
          </li>
        </ul>
      </div>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={profile.isMinor}
          onChange={(e) => onUpdateProfile({ isMinor: e.target.checked })}
        />
        <span>
          {isHi
            ? 'मैं 18 वर्ष से कम आयु की हूँ (बाल सुरक्षा व 1098 प्राथमिकता सक्रिय करें)'
            : 'I am under 18 years of age (enable minor safeguarding & Childline 1098 priority)'}
        </span>
      </label>

      <div className="field-group">
        <label className="field-label" htmlFor="trusted-phone">
          {isHi ? 'भरोसेमंद संपर्क नंबर (वैकल्पिक)' : 'Trusted Contact Phone (Optional)'}
        </label>
        <input
          id="trusted-phone"
          type="tel"
          className="text-input"
          placeholder="+91 98XXXXXXXX"
          value={profile.trustedContactPhone || ''}
          onChange={(e) => onUpdateProfile({ trustedContactPhone: e.target.value })}
        />
      </div>

      <button type="button" className="btn-primary full-width" onClick={onContinue}>
        {isHi ? 'बिना नाम जारी रखें →' : 'Continue Anonymously →'}
      </button>
    </section>
  );
};
