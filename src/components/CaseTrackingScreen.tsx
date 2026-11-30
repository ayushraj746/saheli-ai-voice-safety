import React, { useState } from 'react';
import { CATEGORY_LABELS } from '../data/constants';
import { addEvidenceNoteToCase, getIncidentById, listIncidents } from '../services/apiClient';
import { IncidentCase, UiLanguage } from '../types/saheli';

interface CaseTrackingScreenProps {
  uiLang: UiLanguage;
  activeCase?: IncidentCase;
  onSelectCase: (c: IncidentCase) => void;
  onOpenForum: () => void;
  onNewReport: () => void;
}

export const CaseTrackingScreen: React.FC<CaseTrackingScreenProps> = ({
  uiLang,
  activeCase,
  onSelectCase,
  onOpenForum,
  onNewReport,
}) => {
  const isHi = uiLang === 'hi';
  const [lookupId, setLookupId] = useState(activeCase?.caseId || '');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const allCases = listIncidents();

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const found = getIncidentById(lookupId);
    if (!found) {
      setLookupError('No matching Case ID found in local records.');
      return;
    }
    setLookupError(null);
    onSelectCase(found);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || !noteInput.trim()) return;
    const updated = addEvidenceNoteToCase(activeCase.caseId, noteInput);
    onSelectCase(updated);
    setNoteInput('');
  };

  const handleDownloadReport = () => {
    if (!activeCase) return;
    const d = activeCase.additionalDetails;
    const lines = [
      `SAHELI AI PRIVATE CASE RECORD`,
      `Case ID: ${activeCase.caseId}`,
      `Status: ${activeCase.status}`,
      `Submitted At: ${activeCase.submittedAt}`,
      `Category: ${CATEGORY_LABELS[activeCase.analysis.category]}`,
      `Urgency: ${activeCase.analysis.urgency}`,
      `Summary: ${activeCase.analysis.summary}`,
      `Location: ${
        activeCase.location
          ? `${activeCase.location.addressLabel} (${activeCase.location.latitude}, ${activeCase.location.longitude})`
          : 'Not attached'
      }`,
      `Vehicle / Description: ${d?.vehicleDescription || 'Not provided'}`,
      `Approximate Time: ${d?.approximateTime || 'Not provided'}`,
      `Witness / CCTV Note: ${d?.witnessOrCctvNote || 'Not provided'}`,
      `Evidence Notes: ${
        (activeCase.evidenceNotes || []).map((n) => `[${n.createdAt}] ${n.text}`).join(' | ') ||
        'None'
      }`,
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCase.caseId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="screen-card" aria-label="Case Tracking">
      <div className="screen-header">
        <h2>{isHi ? 'केस ट्रैकिंग' : 'Case Tracking'}</h2>
        <div className="topbar-actions">
          <button type="button" className="btn-ghost" onClick={onOpenForum}>
            🛡️ {isHi ? 'फ़ोरम' : 'Forum'}
          </button>
          <button type="button" className="btn-ghost" onClick={onNewReport}>
            + {isHi ? 'नया' : 'New'}
          </button>
        </div>
      </div>

      <form className="inline-form" onSubmit={handleLookup}>
        <input
          type="text"
          className="text-input"
          placeholder="Enter Case ID (e.g., SHL-2026-1234)"
          value={lookupId}
          onChange={(e) => setLookupId(e.target.value)}
        />
        <button type="submit" className="btn-secondary">
          {isHi ? 'खोजें' : 'Lookup'}
        </button>
      </form>
      {lookupError && <p className="error-text">{lookupError}</p>}

      {activeCase ? (
        <div className="case-card">
          <div className="row-between">
            <strong>{activeCase.caseId}</strong>
            <span className="status-pill">{activeCase.status}</span>
          </div>
          <p className="muted-meta">
            {isHi ? 'समय:' : 'Submitted:'} {new Date(activeCase.submittedAt).toLocaleString()}
          </p>
          <p>
            <strong>{isHi ? 'श्रेणी:' : 'Category:'}</strong>{' '}
            {CATEGORY_LABELS[activeCase.analysis.category]} ({activeCase.analysis.urgency})
          </p>
          <p>{activeCase.analysis.summary}</p>

          {activeCase.location && (
            <p className="muted-meta">
              📍 {activeCase.location.addressLabel}
              {activeCase.location.landmarkNote ? ` — ${activeCase.location.landmarkNote}` : ''}
            </p>
          )}

          {(activeCase.additionalDetails?.vehicleDescription ||
            activeCase.additionalDetails?.approximateTime ||
            activeCase.additionalDetails?.witnessOrCctvNote) && (
            <div className="info-panel">
              <strong>{isHi ? 'अतिरिक्त निजी विवरण' : 'Private Incident Details'}</strong>
              {activeCase.additionalDetails.vehicleDescription && (
                <p>Vehicle: {activeCase.additionalDetails.vehicleDescription}</p>
              )}
              {activeCase.additionalDetails.approximateTime && (
                <p>Time: {activeCase.additionalDetails.approximateTime}</p>
              )}
              {activeCase.additionalDetails.witnessOrCctvNote && (
                <p>Witness/CCTV: {activeCase.additionalDetails.witnessOrCctvNote}</p>
              )}
            </div>
          )}

          <div className="evidence-box">
            <strong>{isHi ? 'साक्ष्य नोट्स (Evidence Locker)' : 'Evidence Notes'}</strong>
            {(activeCase.evidenceNotes || []).map((n) => (
              <div key={n.id} className="note-row">
                <span>{n.text}</span>
                <small>{new Date(n.createdAt).toLocaleTimeString()}</small>
              </div>
            ))}
            <form className="inline-form" onSubmit={handleAddNote}>
              <input
                type="text"
                className="text-input"
                placeholder="Add timestamped note..."
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
              />
              <button type="submit" className="btn-secondary">
                Add
              </button>
            </form>
          </div>

          <button type="button" className="btn-primary full-width" onClick={handleDownloadReport}>
            Download Private Case Record (.TXT)
          </button>
        </div>
      ) : (
        <p className="subtitle">
          {isHi
            ? 'कोई सक्रिय केस नहीं चुना गया है। नया रिपोर्ट शुरू करें या केस ID खोजें।'
            : 'No case selected yet. Start a support report or look up an existing Case ID.'}
        </p>
      )}

      {allCases.length > 0 && (
        <div className="recent-list">
          <strong>{isHi ? 'हाल के केस' : 'Recent Cases'}</strong>
          {allCases.map((c) => (
            <button
              key={c.caseId}
              type="button"
              className="list-item-btn"
              onClick={() => onSelectCase(c)}
            >
              <span>{c.caseId}</span>
              <span>{c.status}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
