import React from 'react';
import { VERIFIED_HELPLINES } from '../data/constants';
import { UiLanguage } from '../types/saheli';

interface EmergencyScreenProps {
  uiLang: UiLanguage;
  isMinor: boolean;
  onBack: () => void;
  onGoToLocation: () => void;
  onTriggerFakeCall: (caller: string) => void;
}

export const EmergencyScreen: React.FC<EmergencyScreenProps> = ({
  uiLang,
  isMinor,
  onBack,
  onGoToLocation,
  onTriggerFakeCall,
}) => {
  const isHi = uiLang === 'hi';

  return (
    <section className="screen-card" aria-label="Emergency Helplines">
      <div className="screen-header">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← {isHi ? 'वापस' : 'Back'}
        </button>
        <h2>{isHi ? 'आपातकालीन संपर्क' : 'Emergency Contacts'}</h2>
      </div>

      <p className="notice-banner">
        {isHi
          ? 'नंबर दबाने पर आपके फ़ोन का डायलर खुलेगा। यह ऐप नकली डिस्पैच की पुष्टि नहीं करता।'
          : 'Tapping a contact opens your phone dialer. SAHELI AI never simulates or claims external dispatch.'}
      </p>

      {isMinor && (
        <div className="safeguard-banner">
          {isHi
            ? 'बाल सुरक्षा सक्रिय: यदि आप 18 वर्ष से कम हैं, तो Childline 1098 प्राथमिकता पर है।'
            : 'Minor Safeguarding Active: Childline 1098 is highlighted for anyone under 18.'}
        </div>
      )}

      <div className="helpline-list">
        {VERIFIED_HELPLINES.map((c) => {
          const highlight = isMinor && c.category === 'child';
          return (
            <div key={c.id} className={`helpline-card ${highlight ? 'highlighted' : ''}`}>
              <div>
                <strong>{c.name}</strong>
                <p>{c.description}</p>
                <span className="badge">{c.available24x7 ? '24x7' : 'Legal Aid'}</span>
              </div>
              <a href={`tel:${c.number}`} className="btn-call">
                Call {c.number}
              </a>
            </div>
          );
        })}
      </div>

      <div className="action-row">
        <button type="button" className="btn-secondary" onClick={() => onTriggerFakeCall('Papa')}>
          {isHi ? 'फ़ेक कॉल: पापा' : 'Fake Call: Papa'}
        </button>
        <button type="button" className="btn-primary" onClick={onGoToLocation}>
          {isHi ? 'लोकेशन अनुमति व शेयर' : 'Location & Consent'}
        </button>
      </div>
    </section>
  );
};
