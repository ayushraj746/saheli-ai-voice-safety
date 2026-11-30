import React from 'react';
import { UiLanguage } from '../types/saheli';

interface PrivacyLockScreenProps {
  uiLang: UiLanguage;
  onUnlock: () => void;
}

export const PrivacyLockScreen: React.FC<PrivacyLockScreenProps> = ({ uiLang, onUnlock }) => {
  const isHi = uiLang === 'hi';
  return (
    <div className="privacy-lock-shell" role="dialog" aria-label="Privacy Screen Lock">
      <div className="privacy-lock-card">
        <div className="lock-shield">🔒</div>
        <h2>{isHi ? 'स्क्रीन सुरक्षित रूप से लॉक है' : 'SAHELI Privacy Lock Active'}</h2>
        <p>
          {isHi
            ? 'आपके सभी रिपोर्ट विवरण और आवाज़ आउटपुट अस्थायी रूप से छिपा दिए गए हैं।'
            : 'Sensitive report details and audio readback are hidden from view while you are in a public or crowded space.'}
        </p>
        <div className="action-row">
          <button type="button" className="btn-primary" onClick={onUnlock}>
            {isHi ? 'वापस खोलें (Resume)' : 'Resume Session'}
          </button>
          <a href="tel:112" className="btn-call">
            Call 112
          </a>
        </div>
      </div>
    </div>
  );
};
