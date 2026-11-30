import React from 'react';
import { AppScreen, UiLanguage } from '../types/saheli';

interface TopNavBarProps {
  screen: AppScreen;
  uiLang: UiLanguage;
  voiceGuidance: boolean;
  onToggleVoiceGuidance: () => void;
  onToggleLang: () => void;
  onNavigate: (screen: AppScreen) => void;
  onTriggerFakeCall: (caller: string) => void;
  onQuickHide: () => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({
  screen,
  uiLang,
  voiceGuidance,
  onToggleVoiceGuidance,
  onToggleLang,
  onNavigate,
  onTriggerFakeCall,
  onQuickHide,
}) => {
  return (
    <header className="topbar">
      <button type="button" className="brand-btn" onClick={() => onNavigate('dashboard')}>
        <span className="brand-dot" aria-hidden="true" />
        <span>SAHELI AI</span>
      </button>

      <div className="topbar-actions">
        <button
          type="button"
          className={`chip-btn ${voiceGuidance ? 'active-chip' : ''}`}
          onClick={onToggleVoiceGuidance}
          title="Toggle spoken voice guidance"
        >
          {voiceGuidance ? '🔊 Voice' : '🔇 Muted'}
        </button>
        <button type="button" className="chip-btn" onClick={onToggleLang}>
          {uiLang === 'en' ? 'हिंदी' : 'EN'}
        </button>
        <button type="button" className="chip-btn" onClick={() => onTriggerFakeCall('Papa')}>
          {uiLang === 'en' ? '📞 Fake Call' : '📞 फ़ेक कॉल'}
        </button>
        <button
          type="button"
          className="chip-btn"
          onClick={onQuickHide}
          title="Lock and blank sensitive screen details"
        >
          {uiLang === 'en' ? '🔒 Hide' : '🔒 छिपाएं'}
        </button>
        {screen !== 'reviewer' && (
          <button type="button" className="chip-btn" onClick={() => onNavigate('reviewer')}>
            {uiLang === 'en' ? 'Reviewer' : 'रिव्यूअर'}
          </button>
        )}
      </div>
    </header>
  );
};
